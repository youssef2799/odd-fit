// POST /api/returns — customer return / exchange requests, using Shopify's own returns.
//   {action: 'lookup',  orderNumber, contact}                → what can be returned from that order
//   {action: 'request', orderNumber, contact, items: [...]}  → files a return request on the order
// Requests show in Shopify admin on the order as "Return requested". The team approves or declines
// them there, and for an exchange adds the new size/colour while processing the return.
import {admin, clean, fail, findOrder, handler, limited} from './_shopify.js';

const WINDOW_DAYS = Number(process.env.RETURN_WINDOW_DAYS || 14);
const REASONS = {
  too_small: 'SIZE_TOO_SMALL', too_large: 'SIZE_TOO_LARGE', not_as_described: 'NOT_AS_DESCRIBED',
  defective: 'DEFECTIVE', wrong_item: 'WRONG_ITEM', color: 'COLOR', style: 'STYLE', unwanted: 'UNWANTED', other: 'OTHER',
};

const RETURNABLE = `query Returnable($id: ID!) {
  returnableFulfillments(orderId: $id, first: 20) { nodes {
    fulfillment { createdAt }
    returnableFulfillmentLineItems(first: 100) { nodes {
      quantity
      fulfillmentLineItem { id lineItem { title variantTitle image { url } product { id variants(first: 100) { nodes { title availableForSale } } } } }
    } }
  } }
}`;
const REQUEST = `mutation Ask($input: ReturnRequestInput!) {
  returnRequest(input: $input) { return { id name status } userErrors { field message } }
}`;

async function returnable(o) {
  const d = await admin(RETURNABLE, {id: o.id});
  const now = Date.now(), items = [];
  let expired = 0;
  for (const f of d.returnableFulfillments.nodes) {
    const age = (now - new Date(f.fulfillment.createdAt).getTime()) / 864e5;
    for (const r of f.returnableFulfillmentLineItems.nodes) {
      if (r.quantity < 1) continue;
      if (age > WINDOW_DAYS) { expired++; continue; }
      const li = r.fulfillmentLineItem.lineItem;
      items.push({
        id: r.fulfillmentLineItem.id, qty: r.quantity, title: li.title, variant: li.variantTitle || '', image: li.image?.url || null,
        // Other sizes/colours of the same piece that are in stock, for exchanges.
        swaps: (li.product?.variants.nodes || []).filter(v => v.availableForSale && v.title !== li.variantTitle && v.title !== 'Default Title').map(v => v.title),
      });
    }
  }
  return {items, expired};
}

export default handler(async (b, req) => {
  if (limited(req, 'returns', 20, 60 * 60 * 1000)) fail('Too many attempts. Please try again later.');
  const o = await findOrder(b.orderNumber, b.contact);
  if (o.cancelledAt) fail('This order was cancelled, so there’s nothing to return.');
  const {items, expired} = await returnable(o);

  if (b.action === 'lookup') {
    let note = null;
    if (!items.length) {
      note = expired ? `Returns and exchanges are possible within ${WINDOW_DAYS} days of delivery, and this order is past that.`
        : /UNFULFILLED|IN_PROGRESS|PENDING|SCHEDULED|ON_HOLD/i.test(o.displayFulfillmentStatus)
          ? 'This order hasn’t been delivered yet. You can request a return or exchange once it arrives.'
          : 'Nothing in this order can be returned right now. It may already have a return request.';
    }
    return {order: o.name, items, windowDays: WINDOW_DAYS, note};
  }

  if (b.action !== 'request') fail('Unknown action.');
  const want = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
  if (!want.length) fail('Choose at least one piece.');
  const lines = want.map(w => {
    const it = items.find(i => i.id === w.id);
    if (!it) fail('One of the pieces can’t be returned any more. Refresh and try again.');
    const qty = Math.round(Number(w.qty));
    if (!(qty >= 1 && qty <= it.qty)) fail(`Choose a quantity between 1 and ${it.qty} for ${it.title}.`);
    const reason = REASONS[w.reason];
    if (!reason) fail(`Choose a reason for ${it.title}.`);
    const exchange = w.kind === 'exchange';
    if (exchange && !it.swaps.includes(w.exchangeFor)) fail(`Choose the size / colour you want instead of ${it.title}.`);
    const note = [exchange ? `EXCHANGE → ${w.exchangeFor}` : 'RETURN (refund)', clean(w.note, 200)].filter(Boolean).join(' · ');
    return {fulfillmentLineItemId: it.id, quantity: qty, returnReason: reason, customerNote: note.slice(0, 300)};
  });

  const d = await admin(REQUEST, {input: {orderId: o.id, returnLineItems: lines}});
  const err = d.returnRequest.userErrors[0];
  if (err) fail(err.message);
  return {ok: true, order: o.name, request: d.returnRequest.return?.name || null};
});
