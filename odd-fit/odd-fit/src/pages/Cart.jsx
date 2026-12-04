import {useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {ArrowLeft, ShoppingBag, Trash2} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {egp} from '../lib/format.js';
import {ProductImage} from '../components/product.jsx';
import {Crumbs, Empty, Modal, Qty} from '../components/ui.jsx';

export default function Cart() {
  const {lines, subtotal, setQty, clearCart, stores, shopify, shipping} = useApp();
  const [confirm, setConfirm] = useState(false);
  const nav = useNavigate();
  const items = lines.reduce((a, l) => a + l.qty, 0);
  // With Shopify, delivery is priced by the shipping zones set in Shopify admin.
  const ship = shipping;

  if (!lines.length) {
    return (
      <main className="container page">
        <Crumbs items={[['Home', '/'], ['Shopping bag']]} />
        <Empty level="h1" icon={ShoppingBag} title="Your bag is empty" text="Pieces you add will appear here." action={<Link to="/shop" className="btn">Continue shopping</Link>} />
      </main>
    );
  }

  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], ['Shopping bag']]} />
      <header className="page-head row-between">
        <div><h1 className="h1">Shopping bag</h1><p className="muted">{items} item{items === 1 ? '' : 's'}</p></div>
        <button className="link danger" onClick={() => setConfirm(true)}><Trash2 size={15} /> Clear bag</button>
      </header>
      <div className="cart-layout">
        <section aria-label="Items in your bag">
          <ul className="cart-lines">
            {lines.map(l => (
              <li key={l.i} className="cart-line">
                <Link to={'/product/' + l.p.id}><ProductImage p={l.p} color={l.color} className="cart-img" /></Link>
                <div className="cart-info">
                  <div>
                    <p className="card-store">{stores.find(s => s.id === l.p.store)?.name}</p>
                    <Link to={'/product/' + l.p.id} className="cart-name">{l.p.name}</Link>
                    <p className="muted small">Colour: {l.color} · Size: {l.size}</p>
                    <p className="muted small">{egp(l.unit)} each</p>
                  </div>
                  <div className="cart-actions">
                    <Qty value={l.qty} min={1} max={Math.max(1, l.max)} onChange={q => setQty(l.i, q)} />
                    <button className="link" onClick={() => { setQty(l.i, 0); toast.success('Removed from bag'); }}><Trash2 size={15} /> Remove</button>
                  </div>
                </div>
                <b className="cart-total">{egp(l.unit * l.qty)}</b>
              </li>
            ))}
          </ul>
          <Link to="/shop" className="link-arrow back"><ArrowLeft size={16} /> Continue shopping</Link>
        </section>
        <aside className="summary">
          <h2 className="h3">Order summary</h2>
          <div className="sum-row"><span>Subtotal</span><span>{egp(subtotal)}</span></div>
          <div className="sum-row"><span>Delivery</span><span>{shopify ? 'Calculated at checkout' : ship ? egp(ship) : 'Free'}</span></div>
          <div className="sum-row total"><span>{shopify ? 'Estimated total' : 'Total'}</span><span>{egp(subtotal + ship)}</span></div>
          <button className="btn btn-lg btn-block" onClick={() => nav('/checkout')}>Proceed to checkout</button>
          <p className="muted small center">Cash on delivery · Local courier</p>
        </aside>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear your bag?">
        <p className="muted">This removes all {items} item{items === 1 ? '' : 's'} from your bag.</p>
        <div className="btn-row">
          <button className="btn btn-danger" onClick={() => { clearCart(); setConfirm(false); toast.success('Your bag is now empty'); }}>Clear bag</button>
          <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Keep items</button>
        </div>
      </Modal>
    </main>
  );
}
