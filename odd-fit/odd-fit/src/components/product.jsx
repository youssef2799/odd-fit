import {Link} from 'react-router-dom';
import {Heart} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {egp, SW, swatch} from '../lib/format.js';
import {testArtFor} from '../test-data/index.js';
import {Tilt} from './motion.jsx';

const TEE = 'M30 18 L12 32 L20 48 L28 42 L28 102 L72 102 L72 42 L80 48 L88 32 L70 18 Q50 30 30 18Z';
const HOOD = 'M28 24 L8 42 L14 82 L26 78 L28 52 L28 104 L72 104 L72 52 L74 78 L86 82 L92 42 L72 24 Q50 36 28 24Z';
const PANTS = 'M32 14 L68 14 L72 108 L54 108 L50 42 L46 108 L28 108Z';

/** Drawn placeholder for products without photos or test artwork (e.g. new seller items). */
function Garment({type, tags = [], color}) {
  const dark = ['Black', 'Navy', 'Brown', 'Olive', 'Grey', 'Blue'].includes(color);
  const ln = dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)';
  const S = {fill: SW[color] || '#777', stroke: ln, strokeWidth: 1.2, strokeLinejoin: 'round'};
  const L = {fill: 'none', stroke: ln, strokeWidth: 1, strokeLinecap: 'round'};
  const collar = <path {...L} d="M37 19 L50 34 L63 19" />;
  const m = {
    tee: [TEE, <path {...L} d="M37 19 Q50 31 63 19" />],
    polo: [TEE, <g>{collar}<path {...L} d="M50 34 L50 52" /></g>],
    shirt: [TEE, <g>{collar}<path {...L} d="M50 34 L50 102" /></g>],
    hoodie: [HOOD, <g><path {...L} d="M36 24 Q50 8 64 24" /><path {...L} d={tags.includes('zip') ? 'M50 34 L50 104' : 'M40 80 L60 80 L62 98 L38 98Z'} /></g>],
    jacket: [HOOD, <g><path {...L} d="M40 24 L50 42 L60 24" /><path {...L} d="M50 42 L50 104" /></g>],
    pants: [PANTS, <path {...L} d="M32 24 L68 24" />],
    jeans: [PANTS, <path {...L} d="M32 24 L68 24 M46 24 L46 38" />],
    dress: ['M38 14 L62 14 L66 36 L78 108 L22 108 L34 36Z', <path {...L} d="M40 32 L60 32" />],
    abaya: ['M34 14 L66 14 L86 70 L80 74 L70 50 L74 112 L26 112 L30 50 L20 74 L14 70Z', <path {...L} d="M50 20 L50 112" />],
    shoes: ['M10 70 Q10 50 30 52 L44 62 Q60 58 80 66 Q94 70 92 82 L10 82Z', <path {...L} d="M10 76 L92 76" />],
    bag: ['M26 40 L74 40 L80 108 L20 108Z', <path {...L} d="M38 40 Q38 18 50 18 Q62 18 62 40" />],
    belt: ['M8 56 L92 56 L92 66 L8 66Z', <rect {...L} x="44" y="52" width="12" height="18" rx="2" />],
    cap: ['M20 70 Q20 36 52 36 Q80 36 80 70Z M58 70 Q92 70 94 78 L54 78Z', <path {...L} d="M52 36 L52 70" />],
  };
  const [d, extra] = m[type] || m.tee;
  return <svg viewBox="-10 -10 120 140" className="garment" aria-hidden="true"><path {...S} d={d} />{extra}</svg>;
}

/** Product image: real photo → test artwork → drawn placeholder. */
export function ProductImage({p, color, className = '', eager = false}) {
  const c = color || p.colors[0];
  const photo = p.imgByColor?.[c] || p.img;
  const art = !photo && testArtFor(p, c);
  return (
    <div className={'pimg ' + className}>
      {photo ? <img src={photo} alt={`${p.name}${p.colors.length > 1 ? ', ' + c : ''}`} loading={eager ? 'eager' : 'lazy'} />
        : art ? <img src={art.src} alt={art.alt} loading={eager ? 'eager' : 'lazy'} draggable="false" />
          : <Garment type={p.type} tags={p.tags} color={c} />}
    </div>
  );
}

export function FavButton({p, className = ''}) {
  const {favs, toggleFav} = useApp();
  const on = favs.includes(p.id);
  return (
    <button type="button" className={'fav-btn ' + className + (on ? ' on' : '')} aria-pressed={on}
      aria-label={on ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
      onClick={e => { e.preventDefault(); toggleFav(p.id); toast.success(on ? 'Removed from wishlist' : 'Saved to wishlist'); }}>
      <Heart size={17} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}

export function ProductCard({p, isNew = false, color}) {
  const {stores} = useApp();
  const store = stores.find(s => s.id === p.store);
  const main = color && p.colors.includes(color) ? color : p.colors[0];
  const alt = p.colors.find(c => c !== main);
  const badge = !p.stock ? ['Sold out', 'b-out'] : p.stock < 6 ? ['Low stock', 'b-low'] : p.compareAt > p.price ? [`-${Math.round((1 - p.price / p.compareAt) * 100)}%`, 'b-sale'] : isNew ? ['New', 'b-new'] : null;
  return (
    <article className={'card' + (p.stock ? '' : ' is-out')}>
      <Tilt className="card-tilt" max={5}>
      <Link to={'/product/' + p.id} className="card-media" data-cursor="View" aria-label={`${p.name}, ${egp(p.price)}`}>
        <ProductImage p={p} color={main} className="card-img" />
        {alt && <ProductImage p={p} color={alt} className="card-img alt" />}
        {badge && <span className={'badge ' + badge[1]}>{badge[0]}</span>}
        <span className="card-cta" aria-hidden="true">View product</span>
      </Link>
      </Tilt>
      <FavButton p={p} className="card-fav" />
      <div className="card-body">
        <p className="card-store">{store?.name}</p>
        <h3 className="card-title"><Link to={'/product/' + p.id}>{p.name}</Link></h3>
        <div className="card-foot">
          <span className="card-price">{egp(p.price)}{p.compareAt > p.price && <s className="was">{egp(p.compareAt)}</s>}</span>
          <span className="dots" aria-label={`${p.colors.length} colour${p.colors.length > 1 ? 's' : ''}: ${p.colors.join(', ')}`}>
            {p.colors.map(c => <i key={c} style={{background: swatch(c)}} />)}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({items, newIds, color}) {
  return <div className="grid-products">{items.map(p => <ProductCard key={p.id} p={p} color={color} isNew={newIds?.has(p.id)} />)}</div>;
}
