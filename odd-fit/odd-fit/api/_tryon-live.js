// OFF FOR NOW: the live try-on is switched off. Vercel does not serve files in api/ that start with "_".
// To turn it back on, rename this file to tryon-live.js (the theme also needs its live mode back).
// /api/tryon-live — live AI try-on (Decart Lucy VTON, the same kind of model as "Anywear").
//   GET  → {ready: true|false, seconds}
//   POST → {apiKey, expiresAt}: a short-lived Decart client token for ONE live session.
// The permanent key (DECART_API_KEY, set in the Vercel project's environment) never reaches the browser:
// the browser gets a token that lives 60 s, works only from the store's own origins and caps the session length.
// Decart bills per second of live video, so TRYON_LIVE_SECONDS (default 90) limits every session.
import {limited} from './_shopify.js';

const KEY = process.env.DECART_API_KEY;
const SECONDS = Math.max(15, Math.min(600, Number(process.env.TRYON_LIVE_SECONDS) || 90));
const ORIGINS = ['https://odd-fit.myshopify.com', 'https://by0nxq-xs.myshopify.com',
  ...String(process.env.TRYON_ORIGINS || '').split(',').map(s => s.trim().replace(/\/$/, '').toLowerCase()).filter(Boolean)];

function cors(req, res) {
  const o = req.headers.origin;
  if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  return Boolean(o && ORIGINS.includes(o));
}
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export default async function tryonLive(req, res) {
  const allowed = cors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method === 'GET') return send(res, 200, {ready: Boolean(KEY), seconds: SECONDS});
  if (req.method !== 'POST') return send(res, 405, {error: 'Method not allowed'});
  if (!allowed) return send(res, 403, {error: 'Not allowed'});
  if (!KEY) return send(res, 503, {error: 'Live try-on is being set up.'});
  if (limited(req, 'tryon-live', 8, 10 * 60_000)) return send(res, 429, {error: 'Too many tries. Please wait a few minutes.'});
  try {
    const r = await fetch('https://api.decart.ai/v1/client/tokens', {
      method: 'POST',
      headers: {'X-API-KEY': KEY, 'Content-Type': 'application/json'},
      body: JSON.stringify({expiresIn: 60, allowedOrigins: ORIGINS, constraints: {realtime: {maxSessionDuration: SECONDS}}}),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.apiKey) { console.error('[tryon-live] decart', r.status, j?.detail || j?.error); return send(res, 502, {error: 'The live AI is busy right now. Please try again in a minute.'}); }
    return send(res, 200, {apiKey: j.apiKey, expiresAt: j.expiresAt, seconds: SECONDS});
  } catch (e) {
    console.error('[tryon-live]', e);
    return send(res, 500, {error: 'Something went wrong. Please try again in a minute.'});
  }
}
