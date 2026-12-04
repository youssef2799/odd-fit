import {useMemo, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform} from 'framer-motion';
import {ArrowRight, ArrowUpRight, Banknote, Ruler, Search, Sparkles, Store, Truck} from 'lucide-react';
import {useApp} from '../store.jsx';
import {CATEGORIES} from '../lib/format.js';
import {categoryArt} from '../test-data/index.js';
import {ProductGrid, ProductImage} from '../components/product.jsx';
import {SectionHead} from '../components/ui.jsx';
import {Counter, EASE, Magnetic, Marquee, Reveal, RevealText, Stagger, staggerItem} from '../components/motion.jsx';

/** Rotating circular text badge. */
function SpinBadge({text = 'THINK FURTHER · ODD FIT · THINK FURTHER · ODD FIT · '}) {
  return (
    <Link to="/shop" className="spin-badge" aria-label="Shop the collection" data-cursor="Shop">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs><path id="circ" d="M60 60 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0" /></defs>
        <text><textPath href="#circ">{text}</textPath></text>
      </svg>
      <ArrowUpRight className="spin-arrow" size={26} />
    </Link>
  );
}

/** Hero collage that drifts with the pointer and with scroll. */
function HeroArt({items}) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, {stiffness: 60, damping: 18}), sy = useSpring(my, {stiffness: 60, damping: 18});
  const {scrollYProgress} = useScroll({target: ref, offset: ['start start', 'end start']});
  const lift = useTransform(scrollYProgress, [0, 1], [0, -80]);
  const layers = [0.6, -1, 1.4];
  const move = e => {
    if (reduce) return;
    const r = ref.current.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  return (
    <motion.div ref={ref} className="hero-art" onPointerMove={move} onPointerLeave={() => { mx.set(0); my.set(0); }}
      initial={{opacity: 0, scale: 0.94}} animate={{opacity: 1, scale: 1}} transition={{duration: 1.1, ease: EASE, delay: 0.15}}>
      {items.map((p, i) => (
        <Tile key={p.id} p={p} i={i} sx={sx} sy={sy} depth={layers[i]} lift={lift} />
      ))}
      <SpinBadge />
    </motion.div>
  );
}

function Tile({p, i, sx, sy, depth, lift}) {
  const x = useTransform(sx, v => v * 26 * depth);
  const y = useTransform([sy, lift], ([v, l]) => v * 26 * depth + l * (i === 0 ? 0.4 : i === 1 ? 1 : 0.7));
  return (
    <motion.div className={'hero-tile t' + i} style={{x, y}}
      initial={{clipPath: 'inset(100% 0 0 0 round 22px)'}} animate={{clipPath: 'inset(0% 0 0 0 round 22px)'}}
      transition={{duration: 1.1, ease: [0.76, 0, 0.24, 1], delay: 0.3 + i * 0.12}}>
      <Link to={'/product/' + p.id} data-cursor="View">
        <motion.div className="hero-img" initial={{scale: 1.25}} animate={{scale: 1}} transition={{duration: 1.6, ease: EASE, delay: 0.3 + i * 0.12}}>
          <ProductImage p={p} eager />
        </motion.div>
        <span className="hero-tag"><b>{p.name}</b><small>EGP {p.price.toLocaleString('en-US')}</small></span>
      </Link>
    </motion.div>
  );
}

/** Statement whose words light up as it scrolls through the viewport. */
function Manifesto({text}) {
  const ref = useRef(null);
  const {scrollYProgress} = useScroll({target: ref, offset: ['start 85%', 'end 45%']});
  const words = text.split(' ');
  return (
    <p ref={ref} className="manifesto-text">
      {words.map((w, i) => <Word key={i} p={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>)}
    </p>
  );
}
function Word({children, p, range}) {
  const opacity = useTransform(p, range, [0.14, 1]);
  return <motion.span style={{opacity}} className="mw">{children} </motion.span>;
}

export default function Home({ask}) {
  const {products, stores} = useApp();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const inStock = products.filter(p => p.stock > 0);
  const newest = useMemo(() => [...inStock].sort((a, b) => b.id - a.id).slice(0, 8), [products]);
  const newIds = useMemo(() => new Set(newest.map(p => p.id)), [newest]);
  const featured = useMemo(() => [...inStock].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 8), [products]);
  const pick = ids => ids.map(id => products.find(p => p.id === id)).filter(Boolean);
  const heroItems = pick([3, 29, 8]);
  const counts = Object.fromEntries(CATEGORIES.map(c => [c.id, products.filter(p => p.cat === c.id).length]));

  return (
    <main>
      {/* Hero */}
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-in">
          <div className="hero-copy">
            <motion.p className="eyebrow" initial={{opacity: 0, x: -12}} animate={{opacity: 1, x: 0}} transition={{duration: 0.7, ease: EASE, delay: 0.1}}>
              <span className="live-dot" /> New season · Collection 2026
            </motion.p>
            <RevealText as="h1" className="display" delay={0.15} text={['Dressed for', 'the way you', {text: 'move.', className: 'accent'}]} />
            <motion.p className="lead" initial={{opacity: 0, y: 16}} animate={{opacity: 1, y: 0}} transition={{duration: 0.8, ease: EASE, delay: 0.7}}>
              Streetwear, tailoring, denim and modest wear from the city’s best local stores — curated into one collection and delivered to your door.
            </motion.p>
            <motion.div className="btn-row" initial={{opacity: 0, y: 16}} animate={{opacity: 1, y: 0}} transition={{duration: 0.8, ease: EASE, delay: 0.85}}>
              <Magnetic><Link to="/shop" className="btn btn-lg btn-shine">Shop the collection <ArrowRight size={18} /></Link></Magnetic>
              <Magnetic><Link to="/shop?cat=women" className="btn btn-lg btn-ghost">Shop women</Link></Magnetic>
            </motion.div>
            <motion.dl className="hero-stats" initial={{opacity: 0}} animate={{opacity: 1}} transition={{duration: 0.8, delay: 1}}>
              <div><dt><Counter to={products.length} suffix="+" /></dt><dd>Pieces</dd></div>
              <div><dt><Counter to={stores.length} /></dt><dd>Local stores</dd></div>
              <div><dt>COD</dt><dd>Pay on delivery</dd></div>
            </motion.dl>
          </div>
          <HeroArt items={heroItems} />
        </div>
      </section>

      <Marquee className="hero-marquee" items={['New season', 'Streetwear', 'Denim', 'Tailoring', 'Modest wear', 'Sneakers', 'Think further']} />

      {/* Categories */}
      <section className="section">
        <div className="container">
          <SectionHead eyebrow="Explore" title="Shop by category" link="/shop" linkLabel="Shop all" />
          <Stagger className="cat-grid">
            {CATEGORIES.map((c, i) => {
              const art = categoryArt(c.id);
              return (
                <motion.div key={c.id} variants={staggerItem}>
                  <Link to={'/shop?cat=' + c.id} className="cat-card" data-cursor="Explore">
                    <div className="cat-media">{art && <img src={art.src} alt={art.alt} loading="lazy" />}</div>
                    <div className="cat-meta"><span className="cat-idx">0{i + 1}</span><b>{c.name}</b><small className="muted">{counts[c.id]} pieces</small></div>
                    <ArrowUpRight className="cat-arrow" size={20} aria-hidden="true" />
                  </Link>
                </motion.div>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* Manifesto */}
      <section className="section manifesto">
        <div className="container">
          <p className="eyebrow">The odd fit idea</p>
          <Manifesto text="We gathered the city’s best independent stores into one collection — so you can search every rail at once, mix pieces in a single bag, and wear something nobody else on your street has. Think further." />
        </div>
      </section>

      {/* SEARCH COLLECTION banner */}
      <section className="promo-banner" aria-labelledby="search-collection">
        <div className="promo-orb" aria-hidden="true" />
        <div className="container promo-in">
          <div>
            <Reveal><p className="eyebrow inv">Every store · One search</p></Reveal>
            <RevealText as="h2" className="promo-title" text={['SEARCH', 'COLLECTION']} inView stagger={0.1} />
          </div>
          <Reveal className="promo-side" delay={0.15}>
            <p>Over {products.length} pieces from {stores.length} local stores. Search by name, colour or style — or browse everything at once.</p>
            <form className="promo-search" role="search" onSubmit={e => { e.preventDefault(); nav('/shop' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')); }}>
              <Search size={18} aria-hidden="true" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Try “linen shirt” or “black”" aria-label="Search the collection" enterKeyHint="search" />
              <button className="btn btn-inv" type="submit">Search</button>
            </form>
            <Magnetic><Link to="/shop" className="btn btn-lg btn-inv-outline">Browse the full collection <ArrowRight size={18} /></Link></Magnetic>
          </Reveal>
        </div>
      </section>

      {/* Featured */}
      <section className="section">
        <div className="container">
          <SectionHead eyebrow="Customer favourites" title="Featured pieces" link="/shop?sort=pop" />
          <ProductGrid items={featured} />
        </div>
      </section>

      {/* Promo duo */}
      <section className="section pt0">
        <div className="container duo">
          <Reveal>
            <Link to="/shop?tag=denim" className="duo-card" data-cursor="Shop">
              <div className="duo-art">{pick([8, 7]).map(p => <ProductImage key={p.id} p={p} />)}</div>
              <div className="duo-copy"><p className="eyebrow">The denim edit</p><h3>Washed, wide &amp; built to last</h3><span className="link-arrow">Shop denim <ArrowRight size={16} /></span></div>
            </Link>
          </Reveal>
          <Reveal delay={0.1}>
            <Link to="/shop?tag=formal" className="duo-card dark" data-cursor="Shop">
              <div className="duo-art">{pick([15, 31]).map(p => <ProductImage key={p.id} p={p} />)}</div>
              <div className="duo-copy"><p className="eyebrow">Occasion wear</p><h3>Blazers, dresses &amp; abayas for the big day</h3><span className="link-arrow">Shop occasion <ArrowRight size={16} /></span></div>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* New arrivals */}
      <section className="section band">
        <div className="container">
          <SectionHead eyebrow="Just landed" title="New arrivals" link="/shop?sort=new" />
          <ProductGrid items={newest} newIds={newIds} />
        </div>
      </section>

      {/* Size guide teaser */}
      <section className="section">
        <div className="container">
          <Reveal>
            <Link to="/size-guide" className="fit-band" data-cursor="Fit">
              <span className="fit-ico"><Ruler size={26} /></span>
              <div><p className="eyebrow">Find your fit</p><h3 className="h2">Not sure about your size?</h3><p className="muted">Charts for every category and a fit finder that suggests your size from height and weight.</p></div>
              <span className="btn btn-ghost">Open size guide <ArrowRight size={16} /></span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Stores */}
      <section className="section pt0">
        <div className="container">
          <SectionHead eyebrow="Our partners" title="Shop by store" link="/stores" linkLabel="All stores" />
          <div className="store-strip">
            {stores.map(s => (
              <Link key={s.id} to={'/stores/' + s.id} className="store-pill">
                <span className="store-ini">{s.name[0]}</span>
                <span><b>{s.name}</b><small className="muted">{s.desc}</small></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Service */}
      <section className="section pt0">
        <Stagger className="container perks">
          <motion.div variants={staggerItem}><Truck size={22} /><b>Local delivery</b><p className="muted">Delivered anywhere inside the governorate.</p></motion.div>
          <motion.div variants={staggerItem}><Banknote size={22} /><b>Cash on delivery</b><p className="muted">Pay the courier when your order arrives.</p></motion.div>
          <motion.div variants={staggerItem}><Store size={22} /><b>Many stores, one bag</b><p className="muted">Mix pieces from every store in a single checkout.</p></motion.div>
          <motion.button variants={staggerItem} className="perk-btn" onClick={() => ask('')}><Sparkles size={22} /><b>Ask the style assistant</b><p className="muted">Describe a look and we’ll find it for you.</p></motion.button>
        </Stagger>
      </section>
    </main>
  );
}
