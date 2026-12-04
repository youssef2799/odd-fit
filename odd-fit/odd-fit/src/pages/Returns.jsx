// Returns & exchanges: the customer finds their order, picks pieces, and files a request.
// Requests go to Shopify's own returns (api/returns.js), where the team approves them.
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {CheckCircle2, PackageSearch, RefreshCw, Undo2} from 'lucide-react';
import {post} from '../lib/api.js';
import {Crumbs, Empty, Field} from '../components/ui.jsx';

const REASONS = [
  ['too_small', 'Too small'], ['too_large', 'Too large'], ['color', 'Colour isn’t right'], ['style', 'Style isn’t right'],
  ['not_as_described', 'Not as shown on the site'], ['defective', 'Damaged or faulty'], ['wrong_item', 'Received the wrong item'],
  ['unwanted', 'Changed my mind'], ['other', 'Other'],
];

const STEPS = [
  ['Request', 'Choose the pieces and tell us why.'],
  ['We call you', 'Our team reviews the request and calls to arrange pickup.'],
  ['Pickup & check', 'The courier collects the piece and we check it.'],
  ['Exchange or refund', 'You get the new size/colour, or your money back.'],
];

export default function Returns() {
  const [find, setFind] = useState({orderNumber: '', contact: ''});
  const [order, setOrder] = useState(null); // {order, items, windowDays, note}
  const [pick, setPick] = useState({}); // id → {on, qty, kind, reason, exchangeFor, note}
  const [er, setEr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null);

  const lookup = async e => {
    e.preventDefault();
    if (!find.orderNumber.trim() || !find.contact.trim()) return setEr('Enter your order number and the email or mobile you used.');
    setBusy(true); setEr('');
    try {
      const d = await post('returns', {action: 'lookup', ...find});
      setOrder(d);
      setPick(Object.fromEntries(d.items.map(i => [i.id, {on: d.items.length === 1, qty: 1, kind: i.swaps.length ? 'exchange' : 'return', reason: '', exchangeFor: '', note: ''}])));
    } catch (x) { setEr(x.message); } finally { setBusy(false); }
  };

  const set = (id, patch) => { setPick(p => ({...p, [id]: {...p[id], ...patch}})); setEr(''); };
  const chosen = order ? order.items.filter(i => pick[i.id]?.on) : [];

  const submit = async e => {
    e.preventDefault();
    if (!chosen.length) return setEr('Choose at least one piece.');
    for (const i of chosen) {
      const s = pick[i.id];
      if (!s.reason) return setEr(`Choose a reason for ${i.title}.`);
      if (s.kind === 'exchange' && !s.exchangeFor) return setEr(`Choose the size / colour you want instead of ${i.title}.`);
    }
    setBusy(true); setEr('');
    try {
      const items = chosen.map(i => ({id: i.id, ...pick[i.id]}));
      setDone(await post('returns', {action: 'request', ...find, items}));
    } catch (x) { setEr(x.message); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <main className="container page narrow">
        <div className="placed">
          <CheckCircle2 size={36} strokeWidth={1.5} />
          <div><h1 className="h2">Request received</h1><p className="muted">We got your request for order {done.order}. Our team will call you within 1–2 working days to arrange the pickup.</p></div>
        </div>
        <div className="btn-row"><Link to="/shop" className="btn">Continue shopping</Link></div>
      </main>
    );
  }

  return (
    <main className="container page narrow">
      <Crumbs items={[['Home', '/'], ['Returns & exchanges']]} />
      <header className="page-head"><p className="eyebrow">Help</p><h1 className="h1">Returns & exchanges</h1>
        <p className="muted">Wrong size or not what you expected? Request an exchange or a return within {order?.windowDays || 14} days of delivery. Pieces must be unworn, unwashed and with their tags.</p></header>

      <ol className="ret-steps">{STEPS.map(([t, d], i) => <li key={t}><span className="step-n">{i + 1}</span><b>{t}</b><small className="muted">{d}</small></li>)}</ol>

      <form className="box form" onSubmit={lookup} noValidate>
        <h2 className="h3"><PackageSearch size={20} /> Find your order</h2>
        <div className="grid-2">
          <Field label="Order number" hint="On your order confirmation, e.g. 1001"><input className="input" inputMode="numeric" value={find.orderNumber} disabled={!!order} onChange={e => { setFind({...find, orderNumber: e.target.value}); setEr(''); }} /></Field>
          <Field label="Email or mobile used for the order"><input className="input" value={find.contact} disabled={!!order} onChange={e => { setFind({...find, contact: e.target.value}); setEr(''); }} autoComplete="email" /></Field>
        </div>
        {!order && <button className="btn" disabled={busy}>{busy ? 'Looking…' : 'Find order'}</button>}
        {order && <button type="button" className="link" onClick={() => { setOrder(null); setPick({}); setEr(''); }}>Use another order</button>}
        {!order && er && <p className="form-err" role="alert">{er}</p>}
      </form>

      {order && (order.items.length ? (
        <form className="box form" onSubmit={submit} noValidate>
          <h2 className="h3">Order {order.order}: what would you like to send back?</h2>
          <ul className="ret-items">
            {order.items.map(i => {
              const s = pick[i.id];
              return (
                <li key={i.id} className={s.on ? 'on' : ''}>
                  <label className="ret-head check">
                    <input type="checkbox" checked={s.on} onChange={e => set(i.id, {on: e.target.checked})} />
                    {i.image ? <img src={i.image} alt="" /> : <span className="ret-ph" />}
                    <span><b>{i.title}</b><small className="muted">{i.variant}{i.qty > 1 ? ` · ${i.qty} pieces` : ''}</small></span>
                  </label>
                  {s.on && (
                    <div className="ret-body">
                      <div className="seg" role="radiogroup" aria-label={`Exchange or return ${i.title}`}>
                        <button type="button" role="radio" aria-checked={s.kind === 'exchange'} className={s.kind === 'exchange' ? 'on' : ''} disabled={!i.swaps.length} onClick={() => set(i.id, {kind: 'exchange'})}><RefreshCw size={15} /> Exchange</button>
                        <button type="button" role="radio" aria-checked={s.kind === 'return'} className={s.kind === 'return' ? 'on' : ''} onClick={() => set(i.id, {kind: 'return'})}><Undo2 size={15} /> Return for refund</button>
                      </div>
                      <div className="grid-2">
                        {s.kind === 'exchange' && (
                          <Field label="Exchange for">
                            <select className="input" value={s.exchangeFor} onChange={e => set(i.id, {exchangeFor: e.target.value})}>
                              <option value="">Choose size / colour</option>
                              {i.swaps.map(v => <option key={v}>{v}</option>)}
                            </select>
                          </Field>
                        )}
                        <Field label="Reason">
                          <select className="input" value={s.reason} onChange={e => set(i.id, {reason: e.target.value})}>
                            <option value="">Choose a reason</option>
                            {REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                          </select>
                        </Field>
                        {i.qty > 1 && <Field label="How many"><select className="input" value={s.qty} onChange={e => set(i.id, {qty: +e.target.value})}>{Array.from({length: i.qty}, (_, n) => <option key={n}>{n + 1}</option>)}</select></Field>}
                        <Field label="Anything else? (optional)" className="span-2"><input className="input" value={s.note} maxLength={200} onChange={e => set(i.id, {note: e.target.value})} placeholder="e.g. a small stain on the sleeve" /></Field>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {!order.items.some(i => i.swaps.length) && <p className="muted small">Other sizes and colours are out of stock right now, so only refunds are possible.</p>}
          {er && <p className="form-err" role="alert">{er}</p>}
          <button className="btn btn-lg" disabled={busy || !chosen.length}>{busy ? 'Sending…' : `Request ${chosen.length > 1 ? chosen.length + ' pieces' : ''}`.trim()}</button>
        </form>
      ) : <Empty icon={PackageSearch} title={`Order ${order.order}`} text={order.note} action={<button className="btn btn-ghost" onClick={() => { setOrder(null); setPick({}); }}>Check another order</button>} />)}
    </main>
  );
}
