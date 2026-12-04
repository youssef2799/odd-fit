import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft, LogOut, Package, Plus, Shirt} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {sizesFor} from '../data.js';
import {CATEGORIES, SW, egp} from '../lib/format.js';
import {ProductImage} from '../components/product.jsx';
import {Field, Logo, Modal} from '../components/ui.jsx';
import {ThemeToggle, useLogout} from '../components/layout.jsx';
import {STEPS} from './Order.jsx';

const BLANK = {name: '', price: '', cat: 'men', type: '', colors: [], sizes: [], stock: 10};

export default function Seller() {
  const {me, products, orders, stores, saveProduct, deleteProduct, setStatus} = useApp();
  const [tab, setTab] = useState('Products');
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [askLogout, logoutDialog] = useLogout();
  const store = stores.find(s => s.id === me.storeId);
  const mine = products.filter(p => p.store === me.storeId);
  const inc = orders.filter(o => o.items.some(i => i.store === me.storeId));
  const rev = inc.reduce((a, o) => a + o.items.filter(i => i.store === me.storeId).reduce((s, i) => s + i.price * i.qty, 0), 0);
  const tog = (k, v) => setForm({...form, [k]: form[k].includes(v) ? form[k].filter(x => x !== v) : [...form[k], v]});
  const save = e => {
    e.preventDefault();
    if (!form.name.trim() || !(+form.price > 0) || !form.colors.length || !form.sizes.length) { toast.error('Add a name, a price, at least one colour and one size.'); return; }
    saveProduct({...form, name: form.name.trim(), price: +form.price, stock: Math.max(0, +form.stock || 0), type: form.type || form.cat});
    toast.success('Product saved');
    setForm(null);
  };

  return (
    <div className="dash">
      <aside className="dash-side">
        <Logo h={20} />
        <nav>
          {[['Products', Shirt], ['Orders', Package]].map(([t, Icon]) => (
            <button key={t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setForm(null); }}><Icon size={17} /> {t}</button>
          ))}
        </nav>
        <div className="dash-side-foot">
          <Link to="/"><ArrowLeft size={16} /> Back to shop</Link>
          <button onClick={askLogout}><LogOut size={16} /> Log out</button>
          <ThemeToggle withLabel />
        </div>
      </aside>
      <main className="dash-main">
        <div className="row-between wrap-gap">
          <div><p className="eyebrow">Store dashboard</p><h1 className="h1">{store?.name}</h1></div>
          <button className="btn" onClick={() => { setTab('Products'); setForm({...BLANK}); }}><Plus size={16} /> Add product</button>
        </div>
        <div className="stats">
          <div className="stat"><small className="muted">Products</small><b>{mine.length}</b></div>
          <div className="stat"><small className="muted">Orders</small><b>{inc.length}</b></div>
          <div className="stat"><small className="muted">Revenue (demo data)</small><b>{egp(rev)}</b></div>
        </div>

        {form && (
          <form className="box form" onSubmit={save}>
            <h2 className="h3">{form.id ? 'Edit product' : 'New product'}</h2>
            <div className="grid-2">
              <Field label="Product name"><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></Field>
              <Field label="Price (EGP)"><input className="input" type="number" min="1" value={form.price} onChange={e => setForm({...form, price: e.target.value})} /></Field>
              <Field label="Category">
                <select className="input" value={form.cat} onChange={e => setForm({...form, cat: e.target.value, sizes: []})}>
                  {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Stock"><input className="input" type="number" min="0" value={form.stock} onChange={e => setForm({...form, stock: e.target.value})} /></Field>
            </div>
            <p className="opt-label">Sizes</p>
            <div className="chips">{sizesFor(form.cat).map(s => <button type="button" key={s} aria-pressed={form.sizes.includes(s)} className={'chip' + (form.sizes.includes(s) ? ' on' : '')} onClick={() => tog('sizes', s)}>{s}</button>)}</div>
            <p className="opt-label">Colours</p>
            <div className="chips">{Object.keys(SW).map(c => <button type="button" key={c} aria-pressed={form.colors.includes(c)} className={'chip' + (form.colors.includes(c) ? ' on' : '')} onClick={() => tog('colors', c)}><i className="dot" style={{background: SW[c]}} /> {c}</button>)}</div>
            <div className="btn-row"><button className="btn">Save product</button><button type="button" className="btn btn-ghost" onClick={() => setForm(null)}>Cancel</button></div>
          </form>
        )}

        {tab === 'Products' && (
          <div className="box">
            <h2 className="h3">Your products</h2>
            {mine.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Variants</th><th>Stock</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {mine.map(p => (
                      <tr key={p.id}>
                        <td><span className="t-prod"><ProductImage p={p} className="thumb" /><b>{p.name}</b></span></td>
                        <td>{p.cat}</td>
                        <td>{egp(p.price)}</td>
                        <td className="muted">{p.sizes.length} sizes · {p.colors.length} colours</td>
                        <td><span className={'status ' + (p.stock === 0 ? 's-out' : p.stock < 6 ? 's-low' : 's-ok')}>{p.stock === 0 ? 'Out of stock' : p.stock < 6 ? `Low (${p.stock})` : `In stock (${p.stock})`}</span></td>
                        <td className="t-actions"><button className="link" onClick={() => { setForm({...p}); window.scrollTo({top: 0, behavior: 'smooth'}); }}>Edit</button><button className="link danger" onClick={() => setDel(p)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">No products yet. Add your first one.</p>}
          </div>
        )}

        {tab === 'Orders' && (
          <div className="box">
            <h2 className="h3">Incoming orders</h2>
            {inc.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Order</th><th>Items</th><th>Area</th><th>Payment</th><th>Status</th></tr></thead>
                  <tbody>
                    {inc.map(o => (
                      <tr key={o.id}>
                        <td><b>#{o.id}</b></td>
                        <td className="muted">{o.items.filter(i => i.store === me.storeId).map(i => `${i.name} ×${i.qty}`).join(', ')}</td>
                        <td>{o.addr.area}</td>
                        <td>{o.pay} · {o.paid}</td>
                        <td><select className="input sm" value={o.status} onChange={e => setStatus(o.id, e.target.value)} aria-label={'Status of order ' + o.id}>{STEPS.map(([s]) => <option key={s}>{s}</option>)}</select></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">No orders yet. Orders from customers appear here.</p>}
          </div>
        )}
      </main>
      <Modal open={!!del} onClose={() => setDel(null)} title="Delete product?">
        <p className="muted">“{del?.name}” will be removed from your store.</p>
        <div className="btn-row">
          <button className="btn btn-danger" onClick={() => { deleteProduct(del.id); toast.success('Product deleted'); setDel(null); }}>Delete</button>
          <button className="btn btn-ghost" onClick={() => setDel(null)}>Cancel</button>
        </div>
      </Modal>
      {logoutDialog}
    </div>
  );
}
