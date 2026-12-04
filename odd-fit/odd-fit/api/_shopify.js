// Server-only helpers for the Vercel functions in /api (never bundled into the site).
// The Admin API key stays on the server: SHOPIFY_CLIENT_ID / SHOPIFY_CLIENT_SECRET come from a
// Shopify Dev Dashboard app installed on the store (client credentials grant, 24-hour tokens).
// See SHOPIFY.md → "Reviews and returns".

const env = process.env;
const DOMAIN = String(env.SHOPIFY_STORE_DOMAIN || env.VITE_SHOPIFY_STORE_DOMAIN || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
const VERSION = env.SHOPIFY_ADMIN_API_VERSION || '2026-10';

let cached = null; // {token, exp}

export const configured = () => Boolean(DOMAIN && DOMAIN !== 'mock.shop' && (env.SHOPIFY_ADMIN_TOKEN || (env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET)));

async function token() {
  if (env.SHOPIFY_ADMIN_TOKEN) return env.SHOPIFY_ADMIN_TOKEN;
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch(`https://${DOMAIN}/admin/oauth/access_token`, {
    method: 'POST',
    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'client_credentials', client_id: env.SHOPIFY_CLIENT_ID, client_secret: env.SHOPIFY_CLIENT_SECRET}),
  });
  if (!res.ok) throw new Error(`Shopify sign-in failed (${res.status})`);
  const d = await res.json();
  cached = {token: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000};
  return cached.token;
}

/** Admin GraphQL call. Throws on transport or GraphQL errors. */
export async function admin(query, variables = {}) {
  const res = await fetch(`https://${DOMAIN}/admin/api/${VERSION}/graphql.json`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-Shopify-Access-Token': await token()},
    body: JSON.stringify({query, variables}),
  });
  if (!res.ok) throw new Error(`Shopify responded ${res.status}`);
  const j = await res.json();
  if (j.errors?.length) throw new Error(j.errors.map(e => e.message).join('; '));
  return j.data;
}

// ---------- HTTP helpers (plain Node req/res, so the same code runs on Vercel and in `npm run dev`) ----------
export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20_000) throw new Error('Request too large'); }
  return raw ? JSON.parse(raw) : {};
}

// Best-effort limit per instance (stops casual abuse; Shopify also rate-limits the Admin API).
const hits = new Map();
export function limited(req, key, max, windowMs) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  const k = key + ':' + ip, now = Date.now();
  const list = (hits.get(k) || []).filter(t => now - t < windowMs);
  list.push(now);
  hits.set(k, list);
  return list.length > max;
}

export class UserError extends Error {}
export const fail = m => { throw new UserError(m); };

/** Wraps a handler: method check, JSON errors, never leaks internal messages. */
export function handler(fn) {
  return async (req, res) => {
    if (req.method !== 'POST') return send(res, 405, {error: 'Method not allowed'});
    if (!configured()) return send(res, 503, {error: 'This feature is being set up. Please try again soon.'});
    try { send(res, 200, await fn(await readBody(req), req)); }
    catch (e) {
      if (e instanceof UserError) return send(res, 400, {error: e.message});
      console.error('[api]', e);
      send(res, 500, {error: 'Something went wrong on our side. Please try again in a minute.'});
    }
  };
}

// ---------- Orders ----------
const digits = s => String(s || '').replace(/\D/g, '');
const samePhone = (a, b) => { const x = digits(a).slice(-10), y = digits(b).slice(-10); return x.length === 10 && x === y; };
const sameEmail = (a, b) => a && b && String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

const ORDER = `query Order($q: String!) {
  orders(first: 1, query: $q) { nodes {
    id name createdAt cancelledAt displayFulfillmentStatus
    email phone shippingAddress { phone } billingAddress { phone }
    lineItems(first: 100) { nodes { id title variantTitle quantity product { id } } }
  } }
}`;

/**
 * Finds an order by its number (e.g. "1001" or "#1001") and checks that the email or mobile number
 * matches the one on the order. The same message is returned whether the order or the match is wrong,
 * so nobody can probe which order numbers exist.
 */
export async function findOrder(number, contact) {
  const n = digits(number);
  if (!n || n.length > 10) fail('Enter your order number, e.g. 1001.');
  if (!String(contact || '').trim()) fail('Enter the email or mobile number you used for the order.');
  const d = await admin(ORDER, {q: `name:#${n}`});
  const o = d.orders.nodes[0];
  const ok = o && (sameEmail(contact, o.email)
    || samePhone(contact, o.phone) || samePhone(contact, o.shippingAddress?.phone) || samePhone(contact, o.billingAddress?.phone));
  if (!ok) fail('We couldn’t find an order with that number and email / mobile number.');
  return o;
}

export const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
