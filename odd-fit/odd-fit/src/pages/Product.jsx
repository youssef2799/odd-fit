import {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Link, useParams} from 'react-router-dom';
import {BadgeCheck, Check, Minus as Dash, PenLine, Ruler, ShoppingBag, Star, Truck, Banknote, X, ZoomIn} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {reviewsFor} from '../data.js';
import {SW, swatch, TYPE_LABEL, cap, egp} from '../lib/format.js';
import {FavButton, ProductGrid, ProductImage} from '../components/product.jsx';
import {Accordion, Crumbs, Drawer, Empty, Field, Qty, SectionHead} from '../components/ui.jsx';
import SizeGuide from '../components/SizeGuide.jsx';
import {EASE, Reveal, Stagger, staggerItem} from '../components/motion.jsx';
import {chartFor} from '../lib/sizes.js';
import {post} from '../lib/api.js';

export default function Product({openCart}) {
  const {id} = useParams();
  return <ProductView key={id} id={+id} openCart={openCart} />;
}

function Stars({value}) {
  return <span className="stars" aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map(i => <Star key={i} size={14} fill={i <= Math.round(value) ? 'currentColor' : 'none'} />)}</span>;
}

/** Buyers review a piece with their order number + email/mobile; the team approves it in Shopify first. */
function ReviewForm({p}) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({rating: 0, name: '', title: '', body: '', orderNumber: '', contact: ''});
  const [er, setEr] = useState({}), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const up = k => e => { setF({...f, [k]: e.target.value}); setEr({...er, [k]: undefined, form: undefined}); };
  const submit = async e => {
    e.preventDefault();
    const x = {};
    if (!f.rating) x.rating = 'Choose a star rating';
    if (f.name.trim().length < 2) x.name = 'Enter the name to show';
    if (f.body.trim().length < 10) x.body = 'Write at least a sentence';
    if (!f.orderNumber.trim()) x.orderNumber = 'Enter your order number';
    if (!f.contact.trim()) x.contact = 'Enter the email or mobile used for the order';
    setEr(x);
    if (Object.keys(x).length) return;
    setBusy(true);
    try { await post('reviews', {...f, productId: p.id}); setDone(true); }
    catch (err) { setEr({form: err.message}); }
    finally { setBusy(false); }
  };
  if (done) return <p className="success-line review-done"><Check size={18} /> Thanks! Your review will appear here after a quick check.</p>;
  if (!open) return <button className="btn btn-ghost" onClick={() => setOpen(true)}><PenLine size={16} /> Write a review</button>;
  return (
    <form className="box form review-form" onSubmit={submit} noValidate>
      <div className="row-between"><h3 className="h3">Review {p.name}</h3><button type="button" className="icon-btn sm" aria-label="Close" onClick={() => setOpen(false)}><X size={18} /></button></div>
      <p className="muted small">Only customers who bought this piece can review it. Reviews appear after a quick check.</p>
      <div className="star-pick" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map(i => (
          <button type="button" key={i} role="radio" aria-checked={f.rating === i} aria-label={`${i} star${i > 1 ? 's' : ''}`}
            className={i <= f.rating ? 'on' : ''} onClick={() => { setF({...f, rating: i}); setEr({...er, rating: undefined}); }}>
            <Star size={26} fill={i <= f.rating ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      {er.rating && <small className="field-err">{er.rating}</small>}
      <div className="grid-2">
        <Field label="Name to show" err={er.name}><input className="input" value={f.name} onChange={up('name')} maxLength={40} autoComplete="given-name" /></Field>
        <Field label="Title (optional)"><input className="input" value={f.title} onChange={up('title')} maxLength={80} placeholder="e.g. Great fit" /></Field>
        <Field label="Your review" err={er.body} className="span-2"><textarea className="input" rows={4} value={f.body} onChange={up('body')} maxLength={1500} placeholder="How’s the fit, fabric and colour?" /></Field>
        <Field label="Order number" err={er.orderNumber} hint="On your order confirmation, e.g. 1001"><input className="input" inputMode="numeric" value={f.orderNumber} onChange={up('orderNumber')} /></Field>
        <Field label="Email or mobile used for the order" err={er.contact} hint="Only used to check your purchase; never shown"><input className="input" value={f.contact} onChange={up('contact')} autoComplete="email" /></Field>
      </div>
      {er.form && <p className="form-err" role="alert">{er.form}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Submit review'}</button>
    </form>
  );
}

function ProductView({id, openCart}) {
  const {products, stores, cart, addToCart, catalog, delivery} = useApp();
  const p = products.find(x => x.id === id);
  const [color, setColor] = useState(() => p?.colors[0] || null);
  const [size, setSize] = useState(() => (p?.sizes.length === 1 ? p.sizes[0] : null));
  const [qty, setQty] = useState(1);
  const [view, setView] = useState('front');
  const [sizeErr, setSizeErr] = useState(false);
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState(false);
  const mainRef = useRef(null);
  // Shopify products arrive after the first render: pick the default colour/size once they do.
  useEffect(() => {
    if (!p) return;
    if (!color || !p.colors.includes(color)) setColor(p.colors[0]);
    if (!size && p.sizes.length === 1) setSize(p.sizes[0]);
  }, [p]);

  if (!p && catalog.status === 'loading') {
    return <main className="container page"><Empty level="h1" title="Loading…" text="Getting the latest details for this piece." /></main>;
  }
  if (!p) {
    return <main className="container page"><Empty level="h1" title="Product not found" text="It may have been removed or the link is incorrect." action={<Link to="/shop" className="btn">Back to the collection</Link>} /></main>;
  }
  const store = stores.find(s => s.id === p.store);
  // Shopify products carry stock per colour/size; demo products only have a total.
  const vk = k => p.variants?.[color + '|' + k];
  const sizeOk = s => !p.variants || (vk(s)?.qty || 0) > 0;
  const avail = p.variants ? (size ? vk(size)?.qty || 0 : p.colors.length > 1 ? p.sizes.reduce((a, s) => a + (vk(s)?.qty || 0), 0) : p.stock) : p.stock;
  const inBag = cart.filter(c => c.pid === p.id && (!p.variants || (c.color === color && (!size || c.size === size)))).reduce((a, c) => a + c.qty, 0);
  const left = Math.max(0, avail - inBag);
  const price = (size && vk(size)?.price) || p.price;
  // Demo mode shows sample reviews; Shopify shows real, approved ones. Never show samples to real customers.
  const sf = p.source === 'shopify';
  const showReviews = !p.source || (sf && p.reviews > 0);
  const reviewList = sf ? p.reviewList || [] : reviewsFor(p).map(([name, rating, body]) => ({id: name, name, rating, body}));
  const related = [
    ...products.filter(x => x.id !== p.id && x.type === p.type),
    ...products.filter(x => x.id !== p.id && x.type !== p.type && x.cat === p.cat),
  ].filter(x => x.stock > 0).slice(0, 4);

  const add = () => {
    if (!size) { setSizeErr(true); toast.error('Please choose a size.'); document.querySelector('.size-grid')?.scrollIntoView({block: 'center', behavior: 'smooth'}); return; }
    if (qty > left) { toast.error(left ? `Only ${left} more available.` : 'You already have all available stock in your bag.'); return; }
    addToCart({pid: p.id, color, size, qty});
    toast.success(`${p.name} added to your bag`);
    setQty(1);
    setAdded(true);
    setTimeout(() => { setAdded(false); openCart?.(); }, 650);
  };

  const gallery = [...p.colors.map(c => ['front', c]), ['detail', color]];
  const chart = chartFor(p);
  const pan = e => {
    if (view !== 'detail' || !mainRef.current) return;
    const r = mainRef.current.getBoundingClientRect();
    mainRef.current.style.setProperty('--zx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
    mainRef.current.style.setProperty('--zy', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  };

  return (
    <main className="container page">
      <Crumbs items={[['Home', '/'], [cap(p.cat), '/shop?cat=' + p.cat], [TYPE_LABEL[p.type] || cap(p.type), `/shop?cat=${p.cat}&type=${p.type}`], [p.name]]} />
      <div className="pdp">
        <section className="gallery" aria-label="Product images">
          <motion.div ref={mainRef} className={'gallery-main' + (view === 'detail' ? ' zoomed' : '')} onPointerMove={pan}
            data-cursor={view === 'detail' ? 'Pan' : 'Zoom'} onClick={e => { if (!e.target.closest('button')) setView(view === 'detail' ? 'front' : 'detail'); }}
            initial={{opacity: 0, scale: 0.97}} animate={{opacity: 1, scale: 1}} transition={{duration: 0.8, ease: EASE}}>
            <AnimatePresence initial={false}>
              <motion.div key={color} className="main-img-wrap" initial={{opacity: 0, scale: 1.04}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}} transition={{duration: 0.5, ease: EASE}}>
                <ProductImage p={p} color={color} eager className="main-img" />
              </motion.div>
            </AnimatePresence>
            <FavButton p={p} className="gallery-fav" />
            {!p.stock && <span className="badge b-out">Sold out</span>}
            <button className="gallery-zoom" aria-label={view === 'detail' ? 'Show full view' : 'Zoom in'} onClick={() => setView(view === 'detail' ? 'front' : 'detail')}><ZoomIn size={18} /></button>
          </motion.div>
          <div className="thumbs" role="list">
            {gallery.map(([v, c], i) => {
              const on = view === v && (v === 'detail' || c === color);
              return (
                <button key={v + c + i} role="listitem" className={'thumb-btn' + (on ? ' on' : '') + (v === 'detail' ? ' detail' : '')}
                  aria-label={v === 'detail' ? 'Close-up view' : `View in ${c}`} aria-pressed={on}
                  onClick={() => { setView(v); if (v === 'front') setColor(c); }}>
                  <ProductImage p={p} color={c} />
                </button>
              );
            })}
          </div>
        </section>

        <Stagger className="pdp-info" gap={0.06}>
          <motion.div variants={staggerItem}><Link to={'/stores/' + p.store} className="eyebrow link-plain">{store?.name}</Link></motion.div>
          <motion.h1 variants={staggerItem} className="pdp-title">{p.name}</motion.h1>
          <motion.div variants={staggerItem} className="pdp-meta">
            <span className="pdp-price">{egp(price)}{p.compareAt > price && <s className="was">{egp(p.compareAt)}</s>}</span>
            {showReviews && <a href="#reviews" className="rating"><Stars value={p.rating} /> <span>{p.rating}</span> <span className="muted">({p.reviews} reviews)</span></a>}
          </motion.div>
          <motion.p variants={staggerItem} className="pdp-desc">{p.desc}</motion.p>

          <motion.div variants={staggerItem} className="opt-block">
            <p className="opt-label">Colour <span className="muted">{color}</span></p>
            <div className="swatches lg">
              {p.colors.map(c => (
                <button key={c} className={'swatch' + (color === c ? ' on' : '')} aria-pressed={color === c} aria-label={c} title={c}
                  onClick={() => { setColor(c); setView('front'); if (size && p.variants && !(p.variants[c + '|' + size]?.qty > 0)) setSize(null); }}><i style={{background: swatch(c)}} /></button>
              ))}
            </div>
          </motion.div>

          <motion.div variants={staggerItem} className="opt-block">
            <div className="opt-row">
              <p className="opt-label">Size {size && <span className="muted">{size}</span>}</p>
              {chart && <button className="sg-open" onClick={() => setGuide(true)}><Ruler size={15} /> Size guide</button>}
            </div>
            <div className={'size-grid' + (sizeErr && !size ? ' err' : '')}>
              {p.sizes.map(s => (
                <button key={s} className={'size-btn' + (size === s ? ' on' : '') + (sizeOk(s) ? '' : ' na')} aria-pressed={size === s} disabled={!sizeOk(s)} title={sizeOk(s) ? undefined : 'Sold out in this colour'} onClick={() => { setSize(s); setSizeErr(false); }}>{s}</button>
              ))}
            </div>
            {sizeErr && !size && <small className="field-err">Choose a size to continue.</small>}
          </motion.div>

          <motion.p variants={staggerItem} className={'stock ' + (!avail ? 'out' : avail < 6 ? 'low' : 'ok')}>
            {!avail ? <><Dash size={15} /> Out of stock</> : avail < 6 ? <>Only {avail} left</> : <><Check size={15} /> In stock</>}
            {inBag > 0 && <span className="muted"> · {inBag} in your bag</span>}
          </motion.p>

          <motion.div variants={staggerItem} className="buy-row">
            <Qty value={qty} onChange={setQty} min={1} max={Math.max(1, left)} size="lg" />
            <button className={'btn btn-lg grow add-btn' + (added ? ' added' : '')} disabled={!avail || (!left && !added)} onClick={add}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={added ? 'ok' : 'idle'} className="add-label" initial={{y: 14, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: -14, opacity: 0}} transition={{duration: 0.22}}>
                  {added ? <><Check size={18} /> Added</> : <><ShoppingBag size={18} /> {!avail ? 'Out of stock' : !left ? 'All stock in bag' : 'Add to bag'}</>}
                </motion.span>
              </AnimatePresence>
            </button>
          </motion.div>

          <motion.ul variants={staggerItem} className="assure">
            <li><Truck size={18} /> Local delivery inside the governorate · {egp(delivery.fee)}</li>
            <li><Banknote size={18} /> Cash on delivery available</li>
          </motion.ul>

          <motion.div variants={staggerItem} className="accs">
            <Accordion title="Details & fabric" defaultOpen>
              <p>{p.desc}</p>
              <ul className="spec">
                <li><span>Category</span><span>{cap(p.cat)}</span></li>
                <li><span>Type</span><span>{TYPE_LABEL[p.type] || cap(p.type)}</span></li>
                <li><span>Colours</span><span>{p.colors.join(', ')}</span></li>
                <li><span>Sizes</span><span>{p.sizes.join(', ')}</span></li>
                {p.tags.length > 0 && <li><span>Style</span><span>{p.tags.map(cap).join(', ')}</span></li>}
              </ul>
            </Accordion>
            {chart && (
              <Accordion title="Size & fit">
                <p>Compare your body measurements with the chart. {p.tags.includes('oversized') ? 'This piece has an oversized cut — take your usual size for a relaxed look, or size down for a closer fit.' : p.tags.includes('slim') ? 'This piece has a slim cut — size up if you are between sizes.' : 'True to size.'}</p>
                <button className="link" onClick={() => setGuide(true)}><Ruler size={15} /> Open the size guide &amp; fit finder</button>
              </Accordion>
            )}
            <Accordion title="Delivery & payment">
              <p>Orders are delivered by local courier inside the governorate. A flat delivery fee of {egp(delivery.fee)} is added at checkout. Pay in cash when your order arrives.</p>
            </Accordion>
            <Accordion title="Sold by">
              <p><b>{store?.name}</b>{store?.desc ? ` — ${store.desc}.` : '.'} <Link to={'/stores/' + p.store} className="link">See all pieces from this store</Link></p>
            </Accordion>
          </motion.div>
        </Stagger>
      </div>

      {(!p.source || sf) && <section id="reviews" className="section">
        <SectionHead eyebrow={p.reviews ? `${p.rating} average · ${p.reviews} review${p.reviews === 1 ? '' : 's'}` : 'No reviews yet'} title="Customer reviews" />
        {reviewList.length > 0 && <div className="reviews">
          {reviewList.slice(0, 12).map((r, i) => (
            <Reveal key={r.id} delay={Math.min(i, 3) * 0.08} as="figure" className="review">
              <Stars value={r.rating} />
              {r.title && <b className="review-title">{r.title}</b>}
              <blockquote>{r.body}</blockquote>
              <figcaption className="muted">{r.name}{r.variant && ` · ${r.variant}`}{sf && <span className="verified"><BadgeCheck size={14} /> Verified buyer</span>}</figcaption>
            </Reveal>
          ))}
        </div>}
        {sf && <div className="review-cta">{!reviewList.length && <p className="muted">Bought this piece? Be the first to review it.</p>}<ReviewForm p={p} /></div>}
      </section>}

      {related.length > 0 && (
        <section className="section pt0">
          <SectionHead eyebrow="You may also like" title="Related products" link={'/shop?cat=' + p.cat} />
          <ProductGrid items={related} />
        </section>
      )}

      <Drawer open={guide} onClose={() => setGuide(false)} side="right" label="Size guide" className="sg-drawer">
        <div className="drawer-head">
          <h3>Size guide <span className="muted">· {p.name}</span></h3>
          <button className="icon-btn" aria-label="Close size guide" onClick={() => setGuide(false)}><X size={20} /></button>
        </div>
        <div className="sg-drawer-body">
          <SizeGuide chart={chart || 'tops'} sizes={p.sizes} lockChart onPick={s => { setSize(s); setSizeErr(false); setGuide(false); toast.success(`Size ${s} selected`); }} />
          <Link to="/size-guide" className="link-arrow" onClick={() => setGuide(false)}>All size charts →</Link>
        </div>
      </Drawer>
    </main>
  );
}
