// odd fit's own backend (Supabase: Postgres + Auth + Storage).
// Turned on by VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local; see BACKEND.md.
// Everything that matters (prices, stock, who may see what) is enforced in the database
// (supabase/migrations), never trusted from the browser.
import {createClient} from '@supabase/supabase-js';

const env = import.meta.env;
const url = String(env.VITE_SUPABASE_URL || '').trim();
const key = String(env.VITE_SUPABASE_ANON_KEY || '').trim();

export const BACKEND = {enabled: Boolean(url && key)};
export const sb = BACKEND.enabled ? createClient(url, key, {auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true}}) : null;

const fail = error => { if (error) throw new Error(friendly(error.message)); };
function friendly(m = '') {
  if (/invalid login credentials/i.test(m)) return 'Email or password is incorrect.';
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for our link.';
  if (/already registered|already been registered/i.test(m)) return 'An account with this email already exists. Log in instead.';
  if (/rate limit|too many/i.test(m)) return 'Too many attempts. Please wait a minute and try again.';
  if (/failed to fetch|network/i.test(m)) return 'We couldn’t reach the server. Check your connection.';
  return m;
}

// ---------- Catalogue ------------------------------------------------------
/** Active products of active stores, with sellable stock per colour/size (after the safety buffer). */
export async function fetchCatalog() {
  const [p, v, s, st] = await Promise.all([
    sb.from('products').select('id,name,category,type,description,tags,price,compare_at_price,store_id,created_at,product_images(color,url,position)').eq('status', 'active').order('created_at', {ascending: false}),
    sb.from('catalog_variants').select('id,product_id,color,size,price,available'),
    sb.from('stores').select('id,name,description,logo_url').eq('active', true).order('name'),
    sb.from('settings').select('key,value'),
  ]);
  [p, v, s, st].forEach(r => fail(r.error));
  const settings = Object.fromEntries(st.data.map(r => [r.key, r.value]));
  const byProduct = {};
  for (const x of v.data) (byProduct[x.product_id] ||= []).push(x);
  const products = p.data.map(row => toProduct(row, byProduct[row.id] || [])).filter(x => Object.keys(x.variants).length);
  const stores = s.data.map(x => ({id: x.id, name: x.name, desc: x.description, logo: x.logo_url}));
  return {
    products, stores,
    delivery: {
      fee: Number(settings.shipping_fee ?? 40),
      freeOver: settings.free_shipping_over == null ? null : Number(settings.free_shipping_over),
      areas: Array.isArray(settings.areas) ? settings.areas : [],
    },
  };
}

function toProduct(r, vs) {
  const imgs = [...(r.product_images || [])].sort((a, b) => a.position - b.position);
  const colors = [], sizes = [], variants = {}, imgByColor = {};
  let price = Infinity, stock = 0;
  for (const x of vs) {
    if (!colors.includes(x.color)) colors.push(x.color);
    if (!sizes.includes(x.size)) sizes.push(x.size);
    variants[x.color + '|' + x.size] = {id: x.id, qty: x.available, price: Number(x.price)};
    stock += x.available;
    price = Math.min(price, Number(x.price));
  }
  for (const i of imgs) if (i.color && !imgByColor[i.color]) imgByColor[i.color] = i.url;
  const base = Number(r.price), cmp = r.compare_at_price == null ? null : Number(r.compare_at_price);
  return {
    id: r.id, name: r.name, cat: r.category, type: r.type, desc: r.description, tags: r.tags || [],
    price: Number.isFinite(price) ? price : base, compareAt: cmp && cmp > base ? cmp : null,
    store: r.store_id, colors, sizes: sortSizes(sizes), variants, stock,
    img: imgs.find(i => !i.color)?.url || imgs[0]?.url, imgByColor,
    rating: 0, reviews: 0, createdAt: r.created_at, source: 'odd',
  };
}
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL'];
function sortSizes(a) {
  const rank = s => { const i = SIZE_ORDER.indexOf(s); if (i >= 0) return i; const n = parseFloat(s); return Number.isFinite(n) ? 100 + n : 1000; };
  return [...a].sort((x, y) => rank(x) - rank(y));
}

// ---------- Accounts -------------------------------------------------------
export async function getProfile(user) {
  const {data, error} = await sb.from('profiles').select('id,name,phone,email,role').eq('id', user.id).maybeSingle();
  fail(error);
  // Shop pages treat everyone as a customer; staffRole opens the admin dashboard.
  return {id: user.id, name: data?.name || user.user_metadata?.name || '', email: user.email, phone: data?.phone || '', role: 'customer', staffRole: data?.role || 'customer'};
}

export async function signUp({name, email, phone, password}) {
  const {data, error} = await sb.auth.signUp({
    email: email.trim(), password,
    options: {data: {name: name.trim(), phone}, emailRedirectTo: window.location.origin + '/account'},
  });
  fail(error);
  // With "Confirm email" on, Supabase returns a user with no identities for an address that already exists.
  if (data.user && !data.user.identities?.length) throw new Error(friendly('already registered'));
  return {confirm: !data.session, user: data.user};
}

export async function signIn(email, password) {
  const {data, error} = await sb.auth.signInWithPassword({email: email.trim(), password});
  fail(error);
  return data.user;
}

export const signOut = () => sb.auth.signOut();

export async function sendReset(email) {
  const {error} = await sb.auth.resetPasswordForEmail(email.trim(), {redirectTo: window.location.origin + '/reset-password'});
  fail(error);
}

export async function setPassword(password) {
  const {error} = await sb.auth.updateUser({password});
  fail(error);
}

export async function saveProfile(id, {name, phone, email}, currentEmail) {
  const {error} = await sb.from('profiles').update({name, phone: phone || null}).eq('id', id);
  fail(error);
  if (email && email.toLowerCase() !== String(currentEmail).toLowerCase()) {
    const r = await sb.auth.updateUser({email}, {emailRedirectTo: window.location.origin + '/account'});
    fail(r.error);
    return {notice: `We sent a link to ${email}. Your email changes once you open it.`};
  }
  return {};
}

// ---------- Orders ---------------------------------------------------------
// The customer sees four steps; the team works with the detailed statuses.
const CUSTOMER_STATUS = {
  pending: 'Pending', confirmed: 'Confirmed', awaiting_store: 'Confirmed', store_confirmed: 'Confirmed',
  picked_up: 'Confirmed', quality_check: 'Confirmed', out_for_delivery: 'Out for delivery', delivered: 'Delivered',
  refused: 'Cancelled', cancelled: 'Cancelled', returned: 'Returned',
};
export const STATUS_NOTE = {
  pending: 'We’ll call you shortly to confirm your order.',
  confirmed: 'You confirmed the order. We’re asking the stores to set your pieces aside.',
  awaiting_store: 'Waiting for the stores to confirm your pieces.',
  store_confirmed: 'The stores confirmed your pieces. A courier is collecting them.',
  picked_up: 'Your pieces were collected from the stores.',
  quality_check: 'We’re checking and packing your order.',
  out_for_delivery: 'The courier is on the way. Keep your phone nearby.',
  delivered: 'Delivered. Enjoy your new pieces.',
  refused: 'This order was refused at delivery.',
  cancelled: 'This order was cancelled.',
  returned: 'This order was returned.',
};

const ORDER_COLS = 'id,customer_id,created_at,name,phone,email,area,address,notes,payment_method,payment_status,subtotal,discount,shipping_fee,total,status,order_items(product_id,store_id,name,color,size,unit_price,qty,status),order_events(status,note,created_at)';

function toOrder(o) {
  return {
    id: o.id, userId: o.customer_id, date: o.created_at,
    items: (o.order_items || []).map(i => ({pid: i.product_id, name: i.name, store: i.store_id, price: Number(i.unit_price), color: i.color, size: i.size, qty: i.qty})),
    subtotal: Number(o.subtotal), discount: Number(o.discount), ship: Number(o.shipping_fee), total: Number(o.total),
    pay: o.payment_method === 'cod' ? 'Cash on Delivery' : 'Card', paid: o.payment_status === 'paid' ? 'Paid' : o.payment_status === 'refunded' ? 'Refunded' : 'Unpaid',
    addr: {name: o.name, phone: o.phone, area: o.area, street: o.address, notes: o.notes},
    status: CUSTOMER_STATUS[o.status] || 'Pending', stage: o.status, note: STATUS_NOTE[o.status],
    canCancel: ['pending', 'confirmed'].includes(o.status),
    events: [...(o.order_events || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}

export async function fetchMyOrders(uid) {
  const {data, error} = await sb.from('orders').select(ORDER_COLS).eq('customer_id', uid).order('created_at', {ascending: false});
  fail(error);
  return data.map(toOrder);
}

/** Places a cash-on-delivery order. The database re-checks stock and computes every price. */
export async function placeOrder(lines, f) {
  const items = lines.map(l => ({variant_id: l.v.id, qty: l.qty}));
  const contact = {name: f.name, phone: f.phone, email: f.email, area: f.area, address: f.street, notes: f.notes};
  const {data, error} = await sb.rpc('place_order', {p_items: items, p_contact: contact, p_payment: 'cod'});
  fail(error);
  return Number(data);
}

export async function cancelOrder(id) {
  const {error} = await sb.rpc('cancel_my_order', {p_order: id});
  fail(error);
}
