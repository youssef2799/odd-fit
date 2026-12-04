// POST /api/reviews — a customer reviews a piece they bought.
// Only buyers can review: the order number + email/mobile must match an order that contains the product.
// Reviews are saved in Shopify as "odd_review" entries (Content → Metaobjects) with status DRAFT;
// they appear on the site only after the team sets them to Active. One review per product per order.
import {admin, clean, fail, findOrder, handler, limited} from './_shopify.js';

const TYPE = 'odd_review';

const DEFINE = `mutation Define($d: MetaobjectDefinitionCreateInput!) {
  metaobjectDefinitionCreate(definition: $d) { metaobjectDefinition { id } userErrors { message code } }
}`;
const CREATE = `mutation Review($m: MetaobjectCreateInput!) {
  metaobjectCreate(metaobject: $m) { metaobject { id handle } userErrors { message code field } }
}`;

/** Creates the review type the first time (customers can read Active reviews; drafts stay private). */
export async function ensureDefinition() {
  const d = await admin(DEFINE, {d: {
    type: TYPE, name: 'Product review', displayNameKey: 'title',
    access: {storefront: 'PUBLIC_READ'},
    capabilities: {publishable: {enabled: true}},
    fieldDefinitions: [
      {key: 'product', name: 'Product', type: 'product_reference', required: true},
      {key: 'rating', name: 'Rating (1–5)', type: 'number_integer', required: true, validations: [{name: 'min', value: '1'}, {name: 'max', value: '5'}]},
      {key: 'title', name: 'Title', type: 'single_line_text_field'},
      {key: 'body', name: 'Review', type: 'multi_line_text_field', required: true},
      {key: 'author', name: 'Name shown', type: 'single_line_text_field', required: true},
      {key: 'variant', name: 'Colour / size bought', type: 'single_line_text_field'},
      {key: 'order', name: 'Order (private)', type: 'single_line_text_field'},
    ],
  }});
  const err = d.metaobjectDefinitionCreate.userErrors.find(e => e.code !== 'TAKEN');
  if (err) throw new Error('Review type setup failed: ' + err.message);
}

export default handler(async (b, req) => {
  if (limited(req, 'reviews', 6, 60 * 60 * 1000)) fail('Too many reviews from this connection. Please try again later.');
  const productId = Number(b.productId);
  const rating = Math.round(Number(b.rating));
  const title = clean(b.title, 80), body = clean(b.body, 1500), author = clean(b.name, 40);
  if (!Number.isInteger(productId) || productId <= 0) fail('Unknown product.');
  if (!(rating >= 1 && rating <= 5)) fail('Choose a rating from 1 to 5 stars.');
  if (author.length < 2) fail('Enter the name to show with your review.');
  if (body.length < 10) fail('Write at least a sentence about the piece.');

  const o = await findOrder(b.orderNumber, b.contact);
  if (o.cancelledAt) fail('This order was cancelled, so it can’t be reviewed.');
  const gid = `gid://shopify/Product/${productId}`;
  const line = o.lineItems.nodes.find(l => l.product?.id === gid);
  if (!line) fail('That order doesn’t include this piece. Use the order you bought it in.');

  const m = {
    type: TYPE,
    handle: `review-${o.name.replace(/\D/g, '')}-${productId}`,
    capabilities: {publishable: {status: 'DRAFT'}},
    fields: [
      {key: 'product', value: gid}, {key: 'rating', value: String(rating)}, {key: 'title', value: title},
      {key: 'body', value: body}, {key: 'author', value: author}, {key: 'variant', value: line.variantTitle || ''},
      {key: 'order', value: o.name},
    ].filter(f => f.value !== ''),
  };
  let d = await admin(CREATE, {m});
  if (d.metaobjectCreate.userErrors.some(e => /definition|type/i.test(e.message) && !/taken|already/i.test(e.message))) {
    await ensureDefinition();
    d = await admin(CREATE, {m});
  }
  const err = d.metaobjectCreate.userErrors[0];
  if (err) {
    if (err.code === 'TAKEN' || /taken|already/i.test(err.message)) fail('You already reviewed this piece from that order. Thank you!');
    throw new Error(err.message);
  }
  return {ok: true};
});
