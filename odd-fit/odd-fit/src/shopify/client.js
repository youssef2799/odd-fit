// Shopify Storefront API connection (frontend only).
// Turned on by VITE_SHOPIFY_STORE_DOMAIN in .env; without it the site keeps using the local demo data.
// Setup and catalogue conventions: see SHOPIFY.md.
import {CATEGORIES, TYPE_LABEL} from '../lib/format.js';

const env = import.meta.env;
const domain = String(env.VITE_SHOPIFY_STORE_DOMAIN || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
const version = env.VITE_SHOPIFY_API_VERSION || '2026-10';

export const SHOPIFY = {
  // The own backend (VITE_SUPABASE_URL) wins when both are set.
  enabled: Boolean(domain) && !env.VITE_SUPABASE_URL,
  domain,
  // How many units to hide per variant, so the last piece in a store is never sold twice.
  buffer: Math.max(0, Number(env.VITE_STOCK_BUFFER ?? 1) || 0),
};

// mock.shop is Shopify's public demo catalogue; handy for trying the connection without a store.
const endpoint = domain === 'mock.shop' ? 'https://mock.shop/api' : `https://${domain}/api/${version}/graphql.json`;

async function gql(query, variables = {}) {
  const headers = {'Content-Type': 'application/json'};
  if (env.VITE_SHOPIFY_STOREFRONT_TOKEN) headers['X-Shopify-Storefront-Access-Token'] = env.VITE_SHOPIFY_STOREFRONT_TOKEN;
  const res = await fetch(endpoint, {method: 'POST', headers, body: JSON.stringify({query, variables})});
  if (!res.ok) throw new Error(`Shopify responded ${res.status}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map(e => e.message).join('; '));
  return json.data;
}

const PRODUCTS = `query Catalog($cursor: String) {
  shop { id }
  collections(first: 100) { nodes { handle title description image { url } } }
  products(first: 100, after: $cursor, sortKey: CREATED_AT, reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes {
      id handle title vendor productType tags description createdAt
      featuredImage { url altText }
      variants(first: 100) { nodes {
        id availableForSale quantityAvailable
        price { amount } compareAtPrice { amount }
        selectedOptions { name value }
        image { url }
      } }
    }
  }
}`;

const slug = s => String(s || '').toLowerCase().trim().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-|-$/g, '') || 'odd-fit';
const numId = gid => Number(String(gid).split('/').pop());
const tagValue = (tags, key) => tags.map(t => t.toLowerCase()).find(t => t.startsWith(key + ':'))?.slice(key.length + 1).trim();

const TYPE_WORDS = [
  ['hoodie', /hoodie|sweatshirt/], ['tee', /\btee\b|t-shirt|tshirt/], ['polo', /polo/], ['shirt', /shirt|blouse/],
  ['jeans', /jean|denim pant/], ['pants', /pant|trouser|chino|jogger|cargo|short/], ['jacket', /jacket|coat|blazer|cardigan|puffer/],
  ['dress', /dress/], ['abaya', /abaya/], ['shoes', /shoe|sneaker|sandal|slide|loafer|boot/], ['bag', /bag|tote/],
  ['belt', /belt/], ['cap', /cap|hat|beanie/],
];
const CAT_IDS = CATEGORIES.map(c => c.id);

function guessType(title, productType, tags) {
  const t = tagValue(tags, 'type') || productType.toLowerCase();
  if (TYPE_LABEL[t]) return t;
  const hay = `${title} ${productType} ${tags.join(' ')}`.toLowerCase();
  return TYPE_WORDS.find(([, re]) => re.test(hay))?.[0] || 'tee';
}
function guessCat(type, productType, tags) {
  const c = tagValue(tags, 'cat');
  if (CAT_IDS.includes(c)) return c;
  const lower = tags.map(x => x.toLowerCase());
  if (lower.includes('kids')) return 'kids';
  if (type === 'shoes') return 'shoes';
  if (['bag', 'belt', 'cap'].includes(type)) return 'accessories';
  if (CAT_IDS.includes(productType.toLowerCase())) return productType.toLowerCase();
  return lower.includes('women') ? 'women' : 'men';
}

const isColor = n => /^colou?r$/i.test(n);
const isSize = n => /^size$/i.test(n);

/** Shopify product → the shape the site already uses (see src/data.js). */
function toProduct(n) {
  const tags = n.tags || [];
  const type = guessType(n.title, n.productType || '', tags);
  const variants = {};
  const colors = [], sizes = [];
  let price = Infinity, compareAt = 0, stock = 0;
  const imgByColor = {};
  for (const v of n.variants.nodes) {
    const color = v.selectedOptions.find(o => isColor(o.name))?.value || 'One colour';
    const size = v.selectedOptions.find(o => isSize(o.name))?.value || 'One size';
    if (!colors.includes(color)) colors.push(color);
    if (!sizes.includes(size)) sizes.push(size);
    // quantityAvailable needs the "unauthenticated_read_product_inventory" scope; without it we only know yes/no.
    const raw = v.quantityAvailable;
    const qty = !v.availableForSale ? 0 : raw == null ? 99 : Math.max(0, raw - SHOPIFY.buffer);
    const vp = Number(v.price.amount), vc = Number(v.compareAtPrice?.amount || 0);
    variants[color + '|' + size] = {id: v.id, qty, price: vp};
    stock += qty;
    price = Math.min(price, vp);
    if (vc > vp) compareAt = Math.max(compareAt, vc);
    if (v.image?.url && !imgByColor[color]) imgByColor[color] = v.image.url;
  }
  return {
    id: numId(n.id), handle: n.handle, name: n.title, cat: guessCat(type, n.productType || '', tags), type,
    price: Number.isFinite(price) ? price : 0, compareAt: compareAt || null,
    store: slug(n.vendor), storeName: n.vendor, colors, sizes, tags: tags.map(t => t.toLowerCase()),
    stock, variants, img: n.featuredImage?.url, imgByColor, desc: n.description,
    rating: 0, reviews: 0, createdAt: n.createdAt, source: 'shopify',
  };
}

/** Whole catalogue (pages of 100) plus the stores derived from product vendors. */
export async function fetchCatalog() {
  const nodes = [];
  let cursor = null, shopId = null, collections = [];
  for (let page = 0; page < 10; page++) {
    const d = await gql(PRODUCTS, {cursor});
    shopId = d.shop?.id;
    if (!page) collections = d.collections?.nodes || [];
    nodes.push(...d.products.nodes);
    if (!d.products.pageInfo.hasNextPage) break;
    cursor = d.products.pageInfo.endCursor;
  }
  const products = nodes.map(toProduct).filter(p => Object.keys(p.variants).length);
  // Reviews are optional: if the review type doesn't exist yet, the shop still loads.
  const reviews = await fetchReviews().catch(() => []);
  for (const p of products) {
    const list = reviews.filter(r => r.pid === p.id);
    p.reviewList = list;
    p.reviews = list.length;
    p.rating = list.length ? Math.round(list.reduce((a, r) => a + r.rating, 0) / list.length * 10) / 10 : 0;
  }
  // Each store is a Vendor. A collection whose handle matches the store (e.g. vendor "Nile Store" → handle "nile-store")
  // gives the store page its description and logo.
  const byHandle = new Map(collections.map(c => [c.handle, c]));
  const stores = [...new Map(products.map(p => [p.store, p.storeName])).entries()]
    .map(([id, name]) => { const c = byHandle.get(id); return {id, name, desc: c?.description || '', image: c?.image?.url || null}; })
    .sort((a, b) => a.name.localeCompare(b.name));
  return {products, stores, accountUrl: shopId ? `https://shopify.com/${numId(shopId)}/account` : null};
}

// Approved customer reviews (Shopify metaobjects of type "odd_review" set to Active).
// Drafts never reach the Storefront API, so unapproved reviews can't leak onto the site.
const REVIEWS = `query Reviews($cursor: String) {
  metaobjects(type: "odd_review", first: 250, after: $cursor, sortKey: "updated_at", reverse: true) {
    pageInfo { hasNextPage endCursor }
    nodes { handle updatedAt fields { key value } }
  }
}`;

async function fetchReviews() {
  const out = [];
  let cursor = null;
  for (let page = 0; page < 8; page++) {
    const d = await gql(REVIEWS, {cursor});
    for (const n of d.metaobjects.nodes) {
      const f = Object.fromEntries(n.fields.map(x => [x.key, x.value]));
      const rating = Number(f.rating);
      if (!f.product || !(rating >= 1 && rating <= 5) || !f.body) continue;
      out.push({id: n.handle, pid: numId(f.product), rating, title: f.title || '', body: f.body, name: f.author || 'Customer', variant: f.variant || '', date: n.updatedAt});
    }
    if (!d.metaobjects.pageInfo.hasNextPage) break;
    cursor = d.metaobjects.pageInfo.endCursor;
  }
  return out;
}

const CART_CREATE = `mutation CartCreate($lines: [CartLineInput!]!) {
  cartCreate(input: {lines: $lines}) { cart { checkoutUrl } userErrors { message } }
}`;

/** Creates a Shopify cart from the bag and returns Shopify's secure checkout URL. */
export async function createCheckout(lines) {
  const input = lines.map(l => ({merchandiseId: l.variantId, quantity: l.qty}));
  const d = await gql(CART_CREATE, {lines: input});
  const err = d.cartCreate.userErrors?.[0];
  if (err) throw new Error(err.message);
  return d.cartCreate.cart.checkoutUrl;
}
