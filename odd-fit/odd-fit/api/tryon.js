// /api/tryon — AI try-on for the Shopify theme.
//   GET  → {ready: true|false}  (the theme shows the button only when this is ready)
//   POST {photo: "data:image/jpeg;base64,…", handle: "product-handle", scene: true} → {image: "data:image/…;base64,…"}
//   scene: true puts the shopper in the odd neon studio (like the in-store AI machines); false keeps their background.
// The garment image is read from the store itself (never from a URL the browser sends), the photo is passed
// to the AI and is not stored anywhere. Uses Decart (lucy-image-2) when DECART_API_KEY is set — the same key as the
// live try-on — otherwise Google Gemini with GEMINI_API_KEY. Set one of them in the Vercel project's environment.
import {limited} from './_shopify.js';

const KEY = process.env.GEMINI_API_KEY;
const DECART = process.env.DECART_API_KEY;
const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
const STORE = (process.env.SHOPIFY_STORE_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const ORIGINS = new Set(['https://odd-fit.myshopify.com', 'https://by0nxq-xs.myshopify.com',
  ...String(process.env.TRYON_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean)]);
const MAX_PHOTO = 3_000_000; // ~2.2 MB of image; the theme sends ~150 KB

// The studio: a neon-lit fashion store, like the screen of the in-store AI machine.
const STUDIO = 'a futuristic fashion store with deep blue walls, glowing white and light-blue neon light lines on the ceiling and a bright, clean floor, lit like a studio photo';
const PROMPT = scene => `Virtual try-on. Image 1 is a photo of a person. Image 2 is a clothing product from a shop.
Create a realistic photo of the SAME person from image 1 wearing the product from image 2.
Keep the person's face, hair, skin tone, body shape and pose exactly as in image 1, and keep the rest of their outfit.
Replace only the matching garment (top, bottom, dress, outerwear, shoes or accessory) with the product, keeping its exact colour, print, logo and fabric.
${scene ? `Place the person, full body and centred, in ${STUDIO}.` : 'Keep the background exactly as in image 1.'}
Natural fit, folds and lighting. Photorealistic, no text, no watermark, no extra people.`;

function cors(req, res) {
  const o = req.headers.origin;
  if (o && ORIGINS.has(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  return !o || ORIGINS.has(o);
}
function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > MAX_PHOTO + 2000) throw Object.assign(new Error('too large'), {status: 413}); }
  return raw ? JSON.parse(raw) : {};
}
const dataUrl = s => /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));

async function garment(handle) {
  const r = await fetch(`https://${STORE}/products/${encodeURIComponent(handle)}.js`);
  if (!r.ok) return null;
  const p = await r.json();
  let src = p.featured_image || p.images?.[0];
  if (!src) return null;
  if (src.startsWith('//')) src = 'https:' + src;
  const u = new URL(src);
  if (!/(^|\.)shopify(cdn)?\.com$/.test(u.hostname) && u.hostname !== STORE) return null; // only Shopify's own CDN
  u.searchParams.set('width', '1024');
  const img = await fetch(u);
  if (!img.ok) return null;
  const type = (img.headers.get('content-type') || 'image/jpeg').split(';')[0];
  return {mime_type: /^image\/(jpeg|png|webp)$/.test(type) ? type : 'image/jpeg', data: Buffer.from(await img.arrayBuffer()).toString('base64'), title: p.title, type: p.type || ''};
}

// Decart lucy-image-2: the person photo is edited with the product photo as the reference. Returns image bytes.
async function decart(photo, g, scene) {
  const what = /shoe|sneaker|boot|sandal|حذ|جز/i.test(g.type + ' ' + g.title) ? 'shoes'
    : /pant|jean|trouser|short|skirt|بنطل|جيب/i.test(g.type + ' ' + g.title) ? 'pants'
    : /dress|abaya|فستان|عباي/i.test(g.type + ' ' + g.title) ? 'outfit' : 'top';
  const form = new FormData();
  form.append('data', new Blob([Buffer.from(photo[2], 'base64')], {type: photo[1]}), 'person.jpg');
  form.append('reference_image', new Blob([Buffer.from(g.data, 'base64')], {type: g.mime_type}), 'product.jpg');
  form.append('prompt', `Replace the person's current ${what} with the ${what === 'outfit' ? 'dress' : 'garment'} from the reference image (${g.title}), keeping its exact colors, pattern, logo and fabric, with a natural fit and realistic folds. Keep the person's face, hair, body, pose and the rest of their outfit unchanged. ${scene ? `Change the background to ${STUDIO}.` : 'Keep the background unchanged.'}`);
  form.append('resolution', '720p');
  const r = await fetch('https://api.decart.ai/v1/generate/lucy-image-2', {method: 'POST', headers: {'X-API-KEY': DECART}, body: form});
  if (!r.ok) { console.error('[tryon] decart', r.status, (await r.text().catch(() => '')).slice(0, 300)); return null; }
  const type = (r.headers.get('content-type') || 'image/png').split(';')[0];
  return `data:${/^image\//.test(type) ? type : 'image/png'};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
}

export default async function tryon(req, res) {
  const allowed = cors(req, res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method === 'GET') return send(res, 200, {ready: Boolean((DECART || KEY) && STORE)});
  if (req.method !== 'POST') return send(res, 405, {error: 'Method not allowed'});
  if (!allowed) return send(res, 403, {error: 'Not allowed'});
  if (!(DECART || KEY) || !STORE) return send(res, 503, {error: 'Try-on is being set up. Please try again soon.'});
  if (limited(req, 'tryon', 6, 10 * 60_000)) return send(res, 429, {error: 'Too many tries. Please wait a few minutes.'});
  try {
    const body = await readJson(req);
    const photo = dataUrl(body.photo), handle = String(body.handle || ''), scene = body.scene !== false;
    if (!photo || photo[2].length > MAX_PHOTO) return send(res, 400, {error: 'Please use a clear photo (JPG or PNG).'});
    if (!/^[a-z0-9][a-z0-9-]{0,254}$/i.test(handle)) return send(res, 400, {error: 'Unknown product.'});
    const g = await garment(handle);
    if (!g) return send(res, 400, {error: 'This product has no photo to try on.'});
    if (DECART) {
      const image = await decart(photo, g, scene);
      return image ? send(res, 200, {image}) : send(res, 502, {error: 'The AI is busy right now. Please try again in a minute.'});
    }

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'x-goog-api-key': KEY},
      body: JSON.stringify({
        contents: [{parts: [
          {text: PROMPT(scene) + `\nThe product is: ${g.title}.`},
          {inline_data: {mime_type: photo[1], data: photo[2]}},
          {inline_data: {mime_type: g.mime_type, data: g.data}},
        ]}],
        generationConfig: {responseModalities: ['IMAGE']},
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('[tryon] gemini', r.status, j?.error?.message); return send(res, 502, {error: 'The AI is busy right now. Please try again in a minute.'}); }
    const part = j.candidates?.[0]?.content?.parts?.find(p => p.inlineData || p.inline_data);
    const out = part?.inlineData || part?.inline_data;
    if (!out?.data) return send(res, 422, {error: 'We couldn’t make a picture from this photo. Try a clear, well-lit photo of yourself standing.'});
    return send(res, 200, {image: `data:${out.mimeType || out.mime_type || 'image/png'};base64,${out.data}`});
  } catch (e) {
    if (e.status === 413) return send(res, 413, {error: 'The photo is too large.'});
    console.error('[tryon]', e);
    return send(res, 500, {error: 'Something went wrong. Please try again in a minute.'});
  }
}
