import {useEffect, useMemo, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Search, SlidersHorizontal, X} from 'lucide-react';
import {useApp} from '../store.jsx';
import {CATEGORIES, SW, swatch, TYPE_LABEL, cap} from '../lib/format.js';
import {ProductGrid} from '../components/product.jsx';
import {Crumbs, Drawer, Empty} from '../components/ui.jsx';

const SORTS = {
  pop: ['Popular', (a, b) => b.rating - a.rating || b.reviews - a.reviews],
  new: ['Newest', (a, b) => b.id - a.id],
  low: ['Price: low – high', (a, b) => a.price - b.price],
  high: ['Price: high – low', (a, b) => b.price - a.price],
};
const PRICES = {u500: ['Under EGP 500', 0, 499], '500-1000': ['EGP 500 – 1,000', 500, 1000], '1000-1500': ['EGP 1,000 – 1,500', 1001, 1500], o1500: ['Over EGP 1,500', 1501, Infinity]};
const KEYS = ['cat', 'type', 'store', 'color', 'size', 'price', 'tag'];

function FilterGroup({title, children}) {
  return <fieldset className="fgroup"><legend>{title}</legend>{children}</fieldset>;
}

export default function Shop() {
  const {products, stores} = useApp();
  const [sp, setSp] = useSearchParams();
  const [panel, setPanel] = useState(false);
  const get = k => sp.get(k) || '';
  const q = get('q'), sort = SORTS[get('sort')] ? get('sort') : 'pop';
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    if (k === 'cat') n.delete('type');
    setSp(n, {replace: true});
  };
  const toggle = (k, v) => set(k, get(k) === v ? '' : v);
  const clearAll = () => { const n = new URLSearchParams(); if (sp.get('sort')) n.set('sort', sp.get('sort')); setSp(n, {replace: true}); setText(''); };

  // Debounced live search into the URL.
  useEffect(() => {
    if (text === q) return;
    const t = setTimeout(() => set('q', text.trim()), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const scoped = products.filter(p => !get('cat') || p.cat === get('cat'));
  const options = useMemo(() => ({
    types: [...new Set(scoped.map(p => p.type))],
    colors: [...new Set(products.flatMap(p => p.colors))].filter(c => c !== 'One colour'),
    sizes: [...new Set(scoped.flatMap(p => p.sizes))],
  }), [products, get('cat')]);

  const list = useMemo(() => {
    const t = q.toLowerCase();
    const pr = PRICES[get('price')];
    const tag = get('tag');
    return products.filter(p =>
      (!get('cat') || p.cat === get('cat')) &&
      (!get('type') || p.type === get('type')) &&
      (!get('store') || p.store === get('store')) &&
      (!get('color') || p.colors.includes(get('color'))) &&
      (!get('size') || p.sizes.includes(get('size'))) &&
      (!pr || (p.price >= pr[1] && p.price <= pr[2])) &&
      (!tag || p.tags.includes(tag) || p.type === tag) &&
      (!t || (p.name + ' ' + p.type + ' ' + p.cat + ' ' + p.tags.join(' ') + ' ' + p.colors.join(' ') + ' ' + (stores.find(s => s.id === p.store)?.name || '')).toLowerCase().includes(t))
    ).sort(SORTS[sort][1]);
  }, [products, stores, sp]);

  const store = stores.find(s => s.id === get('store'));
  const title = store ? store.name : get('tag') ? cap(get('tag')) + ' edit' : get('cat') ? cap(get('cat')) : 'The collection';
  const active = KEYS.filter(k => get(k)).map(k => [k, k === 'store' ? store?.name : k === 'price' ? PRICES[get(k)]?.[0] : k === 'type' ? TYPE_LABEL[get(k)] || get(k) : cap(get(k))]);
  if (q) active.unshift(['q', `“${q}”`]);

  const filters = (
    <div className="filters">
      <FilterGroup title="Category">
        <div className="chips">
          <button className={'chip' + (!get('cat') ? ' on' : '')} onClick={() => set('cat', '')}>All</button>
          {CATEGORIES.map(c => <button key={c.id} aria-pressed={get('cat') === c.id} className={'chip' + (get('cat') === c.id ? ' on' : '')} onClick={() => toggle('cat', c.id)}>{c.name}</button>)}
        </div>
      </FilterGroup>
      {options.types.length > 1 && (
        <FilterGroup title="Product type">
          <div className="chips">
            {options.types.map(t => <button key={t} aria-pressed={get('type') === t} className={'chip' + (get('type') === t ? ' on' : '')} onClick={() => toggle('type', t)}>{TYPE_LABEL[t] || cap(t)}</button>)}
          </div>
        </FilterGroup>
      )}
      <FilterGroup title="Colour">
        <div className="swatches">
          {options.colors.map(c => (
            <button key={c} className={'swatch' + (get('color') === c ? ' on' : '')} aria-pressed={get('color') === c} aria-label={c} title={c} onClick={() => toggle('color', c)}>
              <i style={{background: swatch(c)}} />
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Size">
        <div className="chips">
          {options.sizes.map(s => <button key={s} aria-pressed={get('size') === s} className={'chip size' + (get('size') === s ? ' on' : '')} onClick={() => toggle('size', s)}>{s}</button>)}
        </div>
      </FilterGroup>
      <FilterGroup title="Price">
        <div className="radio-list">
          {Object.entries(PRICES).map(([k, [label]]) => (
            <label key={k} className="radio"><input type="radio" name="price" checked={get('price') === k} onChange={() => set('price', k)} onClick={() => get('price') === k && set('price', '')} /><span>{label}</span></label>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Store">
        <select className="input" value={get('store')} onChange={e => set('store', e.target.value)} aria-label="Store">
          <option value="">All stores</option>
          {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </FilterGroup>
    </div>
  );

  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], ['Shop', get('cat') || store || get('tag') ? '/shop' : null], ...(get('cat') || store || get('tag') ? [[title]] : [])]} />
      <header className="page-head">
        <h1 className="h1">{title}</h1>
        <p className="muted">{store ? store.desc : `${list.length} piece${list.length === 1 ? '' : 's'} from local stores`}</p>
      </header>

      <div className="shop-bar">
        <label className="search-field">
          <Search size={18} aria-hidden="true" />
          <input value={text} onChange={e => setText(e.target.value)} placeholder="Search the collection" aria-label="Search products" type="search" enterKeyHint="search" />
          {text && <button className="icon-btn sm" aria-label="Clear search" onClick={() => { setText(''); set('q', ''); }}><X size={16} /></button>}
        </label>
        <button className="btn btn-ghost show-lg filter-btn" onClick={() => setPanel(true)}>
          <SlidersHorizontal size={17} /> Filters {active.length > 0 && <span className="pill-count">{active.length}</span>}
        </button>
        <label className="sort">
          <span className="hide-sm">Sort</span>
          <select className="input" value={sort} onChange={e => set('sort', e.target.value === 'pop' ? '' : e.target.value)} aria-label="Sort products">
            {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </div>

      {active.length > 0 && (
        <div className="active-filters">
          {active.map(([k, label]) => (
            <button key={k} className="chip on removable" onClick={() => { set(k, ''); if (k === 'q') setText(''); }} aria-label={`Remove filter ${label}`}>{label} <X size={14} /></button>
          ))}
          <button className="link" onClick={clearAll}>Clear all</button>
        </div>
      )}

      <div className="shop-layout">
        <aside className="shop-side hide-lg" aria-label="Filters">{filters}</aside>
        <section aria-live="polite">
          <p className="muted small result-count">{list.length} result{list.length === 1 ? '' : 's'}</p>
          {list.length ? <ProductGrid items={list} color={get('color')} />
            : <Empty icon={Search} title="No products match" text="Try removing a filter or searching for something else." action={<button className="btn" onClick={clearAll}>Clear all filters</button>} />}
        </section>
      </div>

      <Drawer open={panel} onClose={() => setPanel(false)} side="bottom" label="Filters" className="filter-sheet">
        <div className="drawer-head"><h3>Filters</h3><button className="icon-btn" aria-label="Close filters" onClick={() => setPanel(false)}><X size={20} /></button></div>
        <div className="sheet-body">{filters}</div>
        <div className="drawer-foot row2">
          <button className="btn btn-ghost" onClick={clearAll}>Clear all</button>
          <button className="btn" onClick={() => setPanel(false)}>Show {list.length} result{list.length === 1 ? '' : 's'}</button>
        </div>
      </Drawer>
    </main>
  );
}
