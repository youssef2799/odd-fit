// TEMPORARY TEST DATA LAYER
// ---------------------------------------------------------------------------
// Artwork supplied in odd-fit-images.json, matched to the catalogue by product id.
// It is kept apart from the catalogue in src/data.js and from anything stored in
// LocalStorage: nothing here is written back. Set TEST_DATA_ENABLED to false to
// fall back to the drawn placeholders (or to real photos set on product.img).
import {PRODUCT_ART, CATEGORY_ART} from './images.js';
import {SW} from '../lib/format.js';

export const TEST_DATA_ENABLED = true;

const DARK = new Set(['Black', 'Navy', 'Brown', 'Olive', 'Grey', 'Blue']);
const cache = new Map();
const toUri = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

/** Test artwork for a product, recoloured to `color` when the catalogue offers it. */
export function testArtFor(product, color) {
  if (!TEST_DATA_ENABLED || !product) return null;
  const art = PRODUCT_ART[product.id];
  // Only use the art if it belongs to this product (seller-created items may reuse ids).
  if (!art || !art.alt.includes(product.name)) return null;
  const want = color && SW[color] ? color : art.color;
  const key = product.id + ':' + want;
  if (!cache.has(key)) {
    let svg = art.svg;
    if (want !== art.color) {
      const line = DARK.has(want) ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)';
      svg = svg.split(`fill="${SW[art.color]}"`).join(`fill="${SW[want]}"`)
        .replace(/rgba\((?:0,0,0|255,255,255),\.35\)/g, line);
    }
    cache.set(key, {src: toUri(svg), alt: art.alt.replace(new RegExp(art.color, 'i'), want.toLowerCase())});
  }
  return cache.get(key);
}

/** Test artwork for a category tile/banner. */
export function categoryArt(id) {
  if (!TEST_DATA_ENABLED) return null;
  const c = CATEGORY_ART[id];
  return c ? {src: toUri(c.svg), alt: c.alt} : null;
}
