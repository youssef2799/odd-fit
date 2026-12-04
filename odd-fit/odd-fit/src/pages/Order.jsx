import {useState} from 'react';
import {Link, useParams, useSearchParams} from 'react-router-dom';
import {CheckCircle2, XCircle} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {egp} from '../lib/format.js';
import {Crumbs, Empty, Pending} from '../components/ui.jsx';

export const STEPS = [
  ['Pending', 'We received your order'],
  ['Confirmed', 'The stores confirmed your items'],
  ['Out for delivery', 'The courier is on the way'],
  ['Delivered', 'Enjoy your new pieces'],
];

export default function Order() {
  const {id} = useParams();
  const [sp] = useSearchParams();
  const {orders, me, setStatus, stores, backend, cancelOrder} = useApp();
  const [cancelling, setCancelling] = useState(false);
  const o = orders.find(x => x.id === +id && x.userId === me.id);
  if (!o) {
    return <main className="container page"><Empty level="h1" title="Order not found" text="We could not find that order on your account." action={<Link to="/account?tab=orders" className="btn">See your orders</Link>} /></main>;
  }
  const closed = ['Cancelled', 'Returned'].includes(o.status);
  const k = Math.max(0, STEPS.findIndex(s => s[0] === o.status));
  const placed = sp.get('placed') === '1';
  const cancel = async () => {
    if (!window.confirm(`Cancel order #${o.id}? This can’t be undone.`)) return;
    setCancelling(true);
    try { await cancelOrder(o.id); toast.success('Your order was cancelled'); } catch (x) { toast.error(x.message); } finally { setCancelling(false); }
  };
  return (
    <main className="container page narrow">
      <Crumbs items={[['Account', '/account'], ['Orders', '/account?tab=orders'], ['#' + o.id]]} />
      {placed && (
        <div className="placed">
          <CheckCircle2 size={36} strokeWidth={1.5} />
          <div><h1 className="h2">Thank you — your order is placed</h1><p className="muted">Order #{o.id}. {backend ? 'We’ll call you shortly to confirm it. ' : ''}Keep {egp(o.total)} ready in cash for the courier.</p></div>
        </div>
      )}
      {!placed && <header className="page-head"><p className="eyebrow">Order #{o.id} · {new Date(o.date).toLocaleDateString()}</p><h1 className="h1">{closed ? 'Order ' + o.status.toLowerCase() : STEPS[k][1]}</h1></header>}
      {!backend && <Pending>Orders are kept by this demo’s local data layer (in this browser). Store notifications and live courier tracking need a backend that is not connected yet.</Pending>}

      <section className="box">
        <h2 className="h3">Status</h2>
        {o.note && <p className="muted">{o.note}</p>}
        {closed
          ? <p className="success-line"><XCircle size={20} /> {o.note || 'This order is closed.'}</p>
          : <ol className="timeline">
              {STEPS.map(([t, d], i) => <li key={t} className={i < k ? 'done' : i === k ? 'current' : ''}><b>{t}</b><small className="muted">{d}</small></li>)}
            </ol>}
      </section>

      <section className="box">
        <h2 className="h3">Items</h2>
        <ul className="order-items">
          {o.items.map((i, x) => (
            <li key={x}>
              <span><Link to={'/product/' + i.pid} className="link-plain"><b>{i.name}</b></Link><small className="muted">{i.color} · {i.size} · Qty {i.qty} · {stores.find(s => s.id === i.store)?.name}</small></span>
              <span>{egp(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="sum-row"><span>Subtotal</span><span>{egp(o.subtotal)}</span></div>
        {o.discount > 0 && <div className="sum-row"><span>Discount</span><span>−{egp(o.discount)}</span></div>}
        <div className="sum-row"><span>Delivery</span><span>{o.ship ? egp(o.ship) : 'Free'}</span></div>
        <div className="sum-row total"><span>Total</span><span>{egp(o.total)}</span></div>
      </section>

      <section className="box grid-2 info-pairs">
        <div><p className="eyebrow">Deliver to</p><p>{o.addr.name}<br />{o.addr.street}, {o.addr.area}<br />{o.addr.phone}</p></div>
        <div><p className="eyebrow">Payment</p><p>{o.pay}<br /><span className="muted">{o.paid}</span></p></div>
      </section>

      <div className="btn-row">
        <Link to="/shop" className="btn">Continue shopping</Link>
        <Link to="/account?tab=orders" className="btn btn-ghost">All orders</Link>
        {backend && o.canCancel && <button className="btn btn-ghost" onClick={cancel} disabled={cancelling}>{cancelling ? 'Cancelling…' : 'Cancel order'}</button>}
      </div>
      {!backend && k < 3 && (
        <details className="demo-tools">
          <summary>Demo tools</summary>
          <p className="muted small">Simulate the next delivery status (local demo data only).</p>
          <button className="btn btn-ghost btn-sm" onClick={() => setStatus(o.id, STEPS[k + 1][0])}>Move to “{STEPS[k + 1][0]}”</button>
        </details>
      )}
    </main>
  );
}
