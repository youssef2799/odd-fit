import {useMemo, useState} from 'react';
import {Link, Navigate, useLocation, useParams} from 'react-router-dom';
import {ArrowRight, Search, Star} from 'lucide-react';
import {useApp} from '../store.jsx';
import {ProductGrid, ProductImage} from '../components/product.jsx';
import {CATEGORIES} from '../lib/format.js';
import {Crumbs, Empty} from '../components/ui.jsx';
import SizeGuide from '../components/SizeGuide.jsx';

export function Protected({role, children}) {
  const {me, authReady} = useApp();
  const loc = useLocation();
  if (!authReady) return <main className="container page" aria-busy="true" />;
  if (!me) return <Navigate to="/login" state={{from: loc.pathname + loc.search}} replace />;
  if (role && me.role !== role) return <Navigate to={me.role === 'seller' ? '/seller' : '/'} replace />;
  return children;
}

export function Stores() {
  const {stores, products} = useApp();
  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], ['Stores']]} />
      <header className="page-head"><h1 className="h1">Our stores</h1><p className="muted">Independent local stores, one collection. Shop a single store or mix them in one bag.</p></header>
      <div className="stores-grid">
        {stores.map(s => {
          const ps = products.filter(p => p.store === s.id);
          const rated = ps.filter(p => p.rating > 0);
          const rating = rated.length ? (rated.reduce((a, p) => a + p.rating, 0) / rated.length).toFixed(1) : null; // no real reviews yet → no stars
          return (
            <Link key={s.id} to={'/stores/' + s.id} className="store-card">
              <div className="store-media">
                {ps.slice(0, 3).map(p => <ProductImage key={p.id} p={p} />)}
                {!ps.length && <span className="store-ini lg">{s.name[0]}</span>}
              </div>
              <div className="store-body">
                <div><b>{s.name}</b><small className="muted">{s.desc}</small></div>
                <div className="store-meta"><span>{ps.length} pieces</span>{rating && <span><Star size={13} fill="currentColor" /> {rating}</span>}</div>
              </div>
              <span className="link-arrow">Explore store <ArrowRight size={16} /></span>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

const SORTS = {
  new: ['Newest', (a, b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id), undefined, {numeric: true})],
  low: ['Price: low to high', (a, b) => a.price - b.price],
  high: ['Price: high to low', (a, b) => b.price - a.price],
};

/** One store's own page: its details and its full list of pieces. */
export function StorePage() {
  const {id} = useParams();
  const {stores, products, catalog} = useApp();
  const [cat, setCat] = useState('all'), [sort, setSort] = useState('new'), [q, setQ] = useState(''), [inStock, setInStock] = useState(false);
  const s = stores.find(x => x.id === id);
  const all = useMemo(() => products.filter(p => p.store === id), [products, id]);
  const cats = CATEGORIES.filter(c => all.some(p => p.cat === c.id));
  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter(p => (cat === 'all' || p.cat === cat) && (!inStock || p.stock > 0)
      && (!t || `${p.name} ${p.type} ${(p.tags || []).join(' ')} ${(p.colors || []).join(' ')}`.toLowerCase().includes(t)))
      .sort(SORTS[sort][1]);
  }, [all, cat, sort, q, inStock]);

  if (!s) {
    if (catalog.status === 'loading') return <main className="container page"><Empty level="h1" title="Loading…" text="Getting this store’s pieces." /></main>;
    return <main className="container page"><Empty level="h1" title="Store not found" text="It may have moved or the link is incorrect." action={<Link to="/stores" className="btn">See all stores</Link>} /></main>;
  }
  const inStockCount = all.filter(p => p.stock > 0).length;
  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], ['Stores', '/stores'], [s.name]]} />
      <header className="store-hero">
        {s.image ? <img src={s.image} alt="" className="store-logo" /> : <span className="store-ini lg">{s.name[0]}</span>}
        <div>
          <p className="eyebrow">Store</p>
          <h1 className="h1">{s.name}</h1>
          {s.desc && <p className="muted">{s.desc}</p>}
          <p className="small muted">{all.length} piece{all.length === 1 ? '' : 's'} · {inStockCount} in stock</p>
        </div>
      </header>

      <div className="store-tools">
        <div className="chips" role="tablist" aria-label="Category">
          <button role="tab" aria-selected={cat === 'all'} className={'chip' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>All <small>{all.length}</small></button>
          {cats.map(c => <button key={c.id} role="tab" aria-selected={cat === c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.name} <small>{all.filter(p => p.cat === c.id).length}</small></button>)}
        </div>
        <div className="store-filters">
          <label className="store-search"><Search size={16} /><input className="input sm" value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${s.name}`} aria-label={`Search ${s.name}`} /></label>
          <label className="check small"><input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} /><span>In stock only</span></label>
          <select className="input sm" value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort">{Object.entries(SORTS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
      </div>

      {items.length ? <ProductGrid items={items} /> : <Empty title="Nothing matches" text="Try another category or clear the search." action={<button className="btn btn-ghost" onClick={() => { setCat('all'); setQ(''); setInStock(false); }}>Clear filters</button>} />}
    </main>
  );
}

export function NotFound() {
  return (
    <main className="container page">
      <Empty level="h1" title="Page not found" text="The page you’re looking for doesn’t exist or has moved." action={<div className="btn-row center"><Link to="/" className="btn">Go home</Link><Link to="/shop" className="btn btn-ghost">Shop the collection</Link></div>} />
    </main>
  );
}

export function SizeGuidePage() {
  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], ['Size guide']]} />
      <header className="page-head guide-head">
        <p className="eyebrow">Fit, measured</p>
        <h1 className="display-sm">Size guide</h1>
        <p className="muted">Body measurements for every category, plus a fit finder that suggests your size. Switch between centimetres and inches anytime.</p>
      </header>
      <SizeGuide chart="tops" />
    </main>
  );
}
