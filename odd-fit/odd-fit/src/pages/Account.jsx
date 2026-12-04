import {useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {ChevronRight, Heart, LogOut, Package, User, LayoutGrid} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {egp, isEmail, isPhone} from '../lib/format.js';
import {ProductGrid} from '../components/product.jsx';
import {useLogout} from '../components/layout.jsx';
import {Empty, Field} from '../components/ui.jsx';

const TABS = [['overview', 'Overview', LayoutGrid], ['orders', 'Orders', Package], ['details', 'Personal information', User], ['wishlist', 'Wishlist', Heart]];

function OrderList({orders}) {
  if (!orders.length) return <Empty icon={Package} title="No orders yet" text="When you place an order it will appear here." action={<Link to="/shop" className="btn">Start shopping</Link>} />;
  return (
    <ul className="orders">
      {orders.map(o => {
        const n = o.items.reduce((a, i) => a + i.qty, 0);
        return (
          <li key={o.id}>
            <Link to={'/order/' + o.id} className="order-row">
              <span><b>Order #{o.id}</b><small className="muted">{new Date(o.date).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})} · {n} item{n === 1 ? '' : 's'}</small></span>
              <span className={'status s-' + o.status.toLowerCase().replace(/\s+/g, '-')}>{o.status}</span>
              <b className="order-total">{egp(o.total)}</b>
              <ChevronRight size={18} className="muted" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Details() {
  const {me, updateProfile} = useApp();
  const [f, setF] = useState({name: me.name, email: me.email, phone: me.phone || ''});
  const [er, setEr] = useState({});
  const dirty = f.name !== me.name || f.email !== me.email || f.phone !== (me.phone || '');
  const save = async e => {
    e.preventDefault();
    const x = {};
    if (f.name.trim().length < 2) x.name = 'Enter your full name';
    if (!isEmail(f.email)) x.email = 'Enter a valid email address';
    if (f.phone && !isPhone(f.phone)) x.phone = 'Enter an 11-digit mobile number starting with 01';
    setEr(x);
    if (Object.keys(x).length) return;
    const r = await updateProfile({...f, name: f.name.trim(), email: f.email.trim()});
    if (r?.notice) setF(x => ({...x, email: me.email}));
    if (r?.error) { setEr({email: r.error}); toast.error(r.error); } else toast.success(r?.notice || 'Your details were saved', {duration: r?.notice ? 6000 : 2600});
  };
  return (
    <form className="box form account-form" onSubmit={save} noValidate>
      <h2 className="h3">Personal information</h2>
      <div className="grid-2">
        <Field label="Full name" err={er.name} className="span-2"><input className="input" value={f.name} onChange={e => setF({...f, name: e.target.value})} autoComplete="name" /></Field>
        <Field label="Email" err={er.email}><input className="input" type="email" value={f.email} onChange={e => setF({...f, email: e.target.value})} autoComplete="email" /></Field>
        <Field label="Mobile number" err={er.phone}><input className="input" inputMode="tel" value={f.phone} onChange={e => setF({...f, phone: e.target.value})} autoComplete="tel" /></Field>
      </div>
      <div className="btn-row">
        <button className="btn" disabled={!dirty}>Save changes</button>
        {dirty && <button type="button" className="btn btn-ghost" onClick={() => { setF({name: me.name, email: me.email, phone: me.phone || ''}); setEr({}); }}>Discard</button>}
      </div>
      <div className="divider" />
      <h3 className="h4">Password</h3>
      <p className="muted small">Need a new password? <Link to="/forgot-password" className="link">Reset it here</Link>.</p>
    </form>
  );
}

export default function Account() {
  const {me, orders, products, favs} = useApp();
  const [sp, setSp] = useSearchParams();
  const tab = TABS.some(t => t[0] === sp.get('tab')) ? sp.get('tab') : 'overview';
  const [askLogout, logoutDialog] = useLogout();
  const mine = orders.filter(o => o.userId === me.id);
  const fav = products.filter(p => favs.includes(p.id));
  const spent = mine.reduce((a, o) => a + o.total, 0);
  const go = t => setSp(t === 'overview' ? {} : {tab: t});

  return (
    <main className="container page">
      <header className="page-head account-head">
        <span className="avatar xl">{me.name.trim()[0]?.toUpperCase()}</span>
        <div><p className="eyebrow">My account</p><h1 className="h1">Hi, {me.name.split(' ')[0]}</h1><p className="muted">{me.email}</p></div>
      </header>
      <div className="account">
        <nav className="account-nav" aria-label="Account sections">
          {TABS.map(([k, label, Icon]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}><Icon size={18} /> <span>{label}</span></button>
          ))}
          <button onClick={askLogout} className="logout"><LogOut size={18} /> <span>Log out</span></button>
        </nav>
        <section className="account-main">
          {tab === 'overview' && (
            <>
              <div className="stats">
                <button className="stat" onClick={() => go('orders')}><small className="muted">Orders</small><b>{mine.length}</b></button>
                <button className="stat" onClick={() => go('wishlist')}><small className="muted">Wishlist</small><b>{fav.length}</b></button>
                <div className="stat"><small className="muted">Total spent</small><b>{egp(spent)}</b></div>
              </div>
              <div className="box">
                <div className="row-between"><h2 className="h3">Recent orders</h2>{mine.length > 3 && <button className="link" onClick={() => go('orders')}>View all</button>}</div>
                <OrderList orders={mine.slice(0, 3)} />
              </div>
              <div className="box">
                <div className="row-between"><h2 className="h3">Account information</h2><button className="link" onClick={() => go('details')}>Edit</button></div>
                <dl className="kv"><dt>Name</dt><dd>{me.name}</dd><dt>Email</dt><dd>{me.email}</dd><dt>Mobile</dt><dd>{me.phone || '—'}</dd></dl>
              </div>
            </>
          )}
          {tab === 'orders' && <div className="box"><h2 className="h3">Order history</h2><OrderList orders={mine} /></div>}
          {tab === 'details' && <Details />}
          {tab === 'wishlist' && (fav.length ? <ProductGrid items={fav} /> : <Empty icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn">Explore the collection</Link>} />)}
        </section>
      </div>
      {logoutDialog}
    </main>
  );
}

export function Wishlist() {
  const {products, favs} = useApp();
  const fav = products.filter(p => favs.includes(p.id));
  return (
    <main className="container page">
      <header className="page-head"><h1 className="h1">Wishlist</h1><p className="muted">{fav.length} saved piece{fav.length === 1 ? '' : 's'}</p></header>
      {fav.length ? <ProductGrid items={fav} /> : <Empty icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Link to="/shop" className="btn">Explore the collection</Link>} />}
    </main>
  );
}
