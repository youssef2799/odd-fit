import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {Banknote, CreditCard, Lock, Smartphone} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {egp, isEmail, isPhone} from '../lib/format.js';
import {ProductImage} from '../components/product.jsx';
import {Crumbs, Empty, Field, Pending} from '../components/ui.jsx';

// Only Cash on Delivery can be completed today. Card and Apple Pay need a payment
// gateway that does not exist yet, so they are shown as unavailable instead of faked.
const METHODS = [
  {id: 'Cash on Delivery', icon: Banknote, title: 'Cash on delivery', text: 'Pay the courier in cash when your order arrives.', ok: true},
  {id: 'Card', icon: CreditCard, title: 'Credit / debit card', text: 'Online card payments are not available yet.', ok: false},
  {id: 'Apple Pay', icon: Smartphone, title: 'Apple Pay', text: 'Not available yet.', ok: false},
];

export default function Checkout() {
  const {me, lines, subtotal, shipping, delivery, placeOrder, backend} = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({name: me.name, phone: me.phone || '', email: me.email, area: '', street: '', notes: ''});
  const [er, setEr] = useState({});
  const [busy, setBusy] = useState(false);
  const pay = 'Cash on Delivery';
  const up = k => e => { setF({...f, [k]: e.target.value}); if (er[k]) setEr({...er, [k]: undefined}); };

  if (!lines.length) {
    return <main className="container page"><Empty level="h1" title="Your bag is empty" text="Add something to your bag before checking out." action={<Link to="/shop" className="btn">Continue shopping</Link>} /></main>;
  }
  const ship = shipping;

  const submit = async e => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = 'Enter your full name';
    if (!isPhone(f.phone)) x.phone = 'Enter an 11-digit mobile number starting with 01';
    if (!isEmail(f.email)) x.email = 'Enter a valid email address';
    if (!f.area) x.area = 'Choose your area';
    if (!f.street.trim()) x.street = 'Enter your street and building';
    setEr(x);
    if (Object.keys(x).length) {
      toast.error('Please check the highlighted fields.');
      setTimeout(() => document.querySelector('.has-err input, .has-err select')?.focus(), 0);
      return;
    }
    setBusy(true);
    try {
      const o = await placeOrder(f, pay, ship);
      nav('/order/' + o.id + '?placed=1', {replace: true});
    } catch (x) {
      setBusy(false);
      toast.error(x.message, {duration: 6000});
    }
  };

  return (
    <main className="container page">
      <Crumbs items={[['Bag', '/cart'], ['Checkout']]} />
      <header className="page-head"><h1 className="h1">Checkout</h1></header>
      <form className="checkout" onSubmit={submit} noValidate>
        <div className="co-main">
          <section className="co-step">
            <h2 className="h3"><span className="step-n">1</span> Contact information</h2>
            <div className="grid-2">
              <Field label="Full name" err={er.name}><input className="input" value={f.name} onChange={up('name')} autoComplete="name" /></Field>
              <Field label="Mobile number" err={er.phone} hint="The courier will call this number"><input className="input" inputMode="tel" value={f.phone} onChange={up('phone')} placeholder="01XXXXXXXXX" autoComplete="tel" /></Field>
              <Field label="Email" err={er.email} className="span-2"><input className="input" type="email" value={f.email} onChange={up('email')} autoComplete="email" /></Field>
            </div>
          </section>

          <section className="co-step">
            <h2 className="h3"><span className="step-n">2</span> Shipping address</h2>
            <div className="grid-2">
              <Field label="Area" err={er.area}>
                <select className="input" value={f.area} onChange={up('area')}>
                  <option value="">Choose your area</option>
                  {delivery.areas.map(a => <option key={a}>{a}</option>)}
                </select>
              </Field>
              <Field label="Street, building & floor" err={er.street}><input className="input" value={f.street} onChange={up('street')} placeholder="e.g. 12 El Galaa St, 3rd floor" autoComplete="street-address" /></Field>
              <Field label="Delivery notes (optional)" className="span-2"><input className="input" value={f.notes} onChange={up('notes')} placeholder="Nearby landmark, best time to call…" /></Field>
            </div>
            <div className="ship-opt"><span><b>Standard local delivery</b><small className="muted">Inside the governorate</small></span><b>{ship ? egp(ship) : 'Free'}</b></div>
          </section>

          <section className="co-step">
            <h2 className="h3"><span className="step-n">3</span> Payment method</h2>
            <div className="pay-list" role="radiogroup" aria-label="Payment method">
              {METHODS.map(m => (
                <label key={m.id} className={'pay-opt' + (m.ok ? (pay === m.id ? ' on' : '') : ' disabled')}>
                  <input type="radio" name="pay" checked={pay === m.id} disabled={!m.ok} readOnly />
                  <m.icon size={20} />
                  <span><b>{m.title}</b><small className="muted">{m.text}</small></span>
                  {!m.ok && <span className="soon">Coming soon</span>}
                </label>
              ))}
            </div>
            <Pending>Online card payments are not connected yet{backend ? ' (planned with Paymob)' : ''} — no card details are collected on this site.</Pending>
          </section>
        </div>

        <aside className="summary co-sum">
          <h2 className="h3">Order summary</h2>
          <ul className="sum-lines">
            {lines.map(l => (
              <li key={l.i}>
                <span className="sum-thumb"><ProductImage p={l.p} color={l.color} /><i>{l.qty}</i></span>
                <span className="grow"><b>{l.p.name}</b><small className="muted">{l.color} · {l.size}</small></span>
                <span>{egp(l.unit * l.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="sum-row"><span>Subtotal</span><span>{egp(subtotal)}</span></div>
          <div className="sum-row"><span>Delivery</span><span>{ship ? egp(ship) : 'Free'}</span></div>
          <div className="sum-row total"><span>Total</span><span>{egp(subtotal + ship)}</span></div>
          <button className="btn btn-lg btn-block" disabled={busy}><Lock size={16} /> {busy ? 'Placing your order…' : 'Place order · Pay on delivery'}</button>
          <p className="muted small center">You pay {egp(subtotal + ship)} in cash when the order arrives.</p>
        </aside>
      </form>
    </main>
  );
}
