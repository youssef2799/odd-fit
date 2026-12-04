import {useEffect, useMemo, useRef, useState} from 'react';
import {Link, NavLink, useLocation, useNavigate} from 'react-router-dom';
import {AnimatePresence, motion} from 'framer-motion';
import {Heart, LogOut, Menu, Moon, Package, Search, ShoppingBag, Sun, Trash2, User, X, ArrowRight} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {useTheme} from '../theme.jsx';
import {CATEGORIES, egp} from '../lib/format.js';
import {SHOPIFY} from '../shopify/client.js';
import {BACKEND} from '../backend/api.js';

// Stores join through the ODD team, not a self-serve seller sign-up, once Shopify runs the shop.
// Only the demo has self-serve seller sign-up; with Shopify or the own backend, ODD lists the stores.
const SELL_LINK = SHOPIFY.enabled || BACKEND.enabled ? '/stores' : '/register';
import {Drawer, Logo, Modal, Qty, useEscape, useLockBody} from './ui.jsx';
import {ProductImage} from './product.jsx';
import {Marquee, RevealText} from './motion.jsx';

export function ThemeToggle({withLabel = false}) {
  const {theme, toggle} = useTheme();
  const dark = theme === 'dark';
  return (
    <button type="button" className={withLabel ? 'theme-row' : 'icon-btn'} onClick={toggle} aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
      {dark ? <Sun size={19} /> : <Moon size={19} />}
      {withLabel && <span>{dark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}

/** Logout confirmation shared by the header menu, mobile menu and account page. */
export function useLogout() {
  const {logout} = useApp();
  const nav = useNavigate();
  const [ask, setAsk] = useState(false);
  const dialog = (
    <Modal open={ask} onClose={() => setAsk(false)} title="Log out?">
      <p className="muted">Your bag and wishlist stay saved on this device for next time.</p>
      <div className="btn-row">
        <button className="btn" onClick={() => { logout(); setAsk(false); toast.success('You are logged out'); nav('/'); }}>Log out</button>
        <button className="btn btn-ghost" onClick={() => setAsk(false)}>Cancel</button>
      </div>
    </Modal>
  );
  return [() => setAsk(true), dialog];
}

const NAV = [['Shop all', '/shop'], ...CATEGORIES.map(c => [c.name, '/shop?cat=' + c.id]), ['Stores', '/stores']];

function SearchOverlay({open, onClose}) {
  const {products} = useApp();
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const input = useRef(null);
  useEscape(open, onClose);
  useLockBody(open);
  useEffect(() => { if (open) { setQ(''); setTimeout(() => input.current?.focus(), 60); } }, [open]);
  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return products.filter(p => (p.name + ' ' + p.type + ' ' + p.cat + ' ' + p.tags.join(' ') + ' ' + p.colors.join(' ')).toLowerCase().includes(t)).slice(0, 6);
  }, [q, products]);
  const go = e => { e.preventDefault(); onClose(); nav('/shop' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '')); };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} onClick={onClose}>
          <motion.div className="search-panel" role="dialog" aria-modal="true" aria-label="Search products"
            initial={{y: -24, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: -24, opacity: 0}} onClick={e => e.stopPropagation()}>
            <div className="container">
              <form className="search-big" onSubmit={go} role="search">
                <Search size={22} aria-hidden="true" />
                <input ref={input} value={q} onChange={e => setQ(e.target.value)} placeholder="Search hoodies, denim, abayas…" aria-label="Search products" enterKeyHint="search" />
                <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}><X size={20} /></button>
              </form>
              {q.trim() ? (
                hits.length ? (
                  <ul className="search-hits">
                    {hits.map(p => (
                      <li key={p.id}>
                        <Link to={'/product/' + p.id} onClick={onClose}>
                          <ProductImage p={p} className="thumb" />
                          <span><b>{p.name}</b><small className="muted">{egp(p.price)}</small></span>
                        </Link>
                      </li>
                    ))}
                    <li className="search-all"><button className="link-arrow" onClick={go}>See all results for “{q.trim()}” <ArrowRight size={16} /></button></li>
                  </ul>
                ) : <p className="muted search-none">No products match “{q.trim()}”. Try a colour, a category or a style.</p>
              ) : (
                <div className="search-suggest">
                  <p className="eyebrow">Popular searches</p>
                  <div className="chips">
                    {['Oversized', 'Denim', 'Linen', 'Abaya', 'Sneakers', 'Hoodie'].map(s => (
                      <button key={s} className="chip" onClick={() => { onClose(); nav('/shop?q=' + s.toLowerCase()); }}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AccountMenu({onLogout}) {
  const {me} = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname, loc.search]);
  useEffect(() => {
    if (!open) return;
    const h = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const k = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('pointerdown', h); document.removeEventListener('keydown', k); };
  }, [open]);
  if (!me) return <Link to="/login" className="icon-btn hide-sm" aria-label="Log in or create an account" title="Account"><User size={19} /></Link>;
  return (
    <div className="menu hide-sm" ref={ref}>
      <button className="icon-btn avatar-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>
        <span className="avatar">{me.name.trim()[0]?.toUpperCase()}</span>
      </button>
      {open && (
        <div className="menu-pop" role="menu">
          <p className="menu-who"><b>{me.name}</b><small className="muted">{me.email}</small></p>
          {me.role === 'seller'
            ? <Link role="menuitem" to="/seller">Store dashboard</Link>
            : <>
              <Link role="menuitem" to="/account"><User size={16} /> My account</Link>
              <Link role="menuitem" to="/account?tab=orders"><Package size={16} /> Orders</Link>
              <Link role="menuitem" to="/wishlist"><Heart size={16} /> Wishlist</Link>
            </>}
          <button role="menuitem" onClick={() => { setOpen(false); onLogout(); }}><LogOut size={16} /> Log out</button>
        </div>
      )}
    </div>
  );
}

export function Header({openCart}) {
  const {cart, favs, me} = useApp();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [askLogout, logoutDialog] = useLogout();
  const loc = useLocation();
  const count = cart.reduce((a, i) => a + i.qty, 0);
  useEffect(() => { setMenu(false); }, [loc.pathname, loc.search]);
  useEffect(() => {
    let last = window.scrollY;
    const h = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      // Tuck the header away while scrolling down, bring it back on the way up.
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > 240); last = y; }
    };
    h();
    window.addEventListener('scroll', h, {passive: true});
    return () => window.removeEventListener('scroll', h);
  }, []);
  const active = to => {
    const [path, qs] = to.split('?');
    if (loc.pathname !== path) return false;
    const want = new URLSearchParams(qs || '').get('cat') || '';
    return path !== '/shop' || (new URLSearchParams(loc.search).get('cat') || '') === want;
  };

  return (
    <>
      <div className="announce">
        <div className="container announce-in">
          <span>Local delivery across the governorate</span>
          <span className="hide-sm">Cash on delivery available</span>
          <span className="hide-md">Many stores, one bag</span>
        </div>
      </div>
      <header className={'header' + (scrolled ? ' scrolled' : '') + (hidden && !menu && !search ? ' tucked' : '')}>
        <div className="container header-in">
          <div className="header-left">
            <button className="icon-btn show-md" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={22} /></button>
            <Logo h={22} />
          </div>
          <nav className="nav-links" aria-label="Main">
            {NAV.map(([label, to]) => <Link key={label} to={to} className={active(to) ? 'active' : ''}>{label}</Link>)}
          </nav>
          <div className="header-right">
            <button className="icon-btn" aria-label="Search products" onClick={() => setSearch(true)}><Search size={19} /></button>
            <ThemeToggle />
            <Link to="/wishlist" className="icon-btn hide-sm" aria-label={`Wishlist, ${favs.length} items`} title="Wishlist">
              <Heart size={19} />{favs.length > 0 && <i className="count">{favs.length}</i>}
            </Link>
            <AccountMenu onLogout={askLogout} />
            <button className="icon-btn" aria-label={`Open bag, ${count} items`} onClick={openCart}>
              <ShoppingBag size={19} />{count > 0 && <motion.i key={count} className="count" initial={{scale: 0.4}} animate={{scale: [1.5, 1]}} transition={{duration: 0.45, ease: [0.22, 1, 0.36, 1]}}>{count}</motion.i>}
            </button>
          </div>
        </div>
      </header>

      <Drawer open={menu} onClose={() => setMenu(false)} side="left" label="Menu" className="mobile-menu">
        <div className="drawer-head">
          <Logo h={20} />
          <button className="icon-btn" aria-label="Close menu" onClick={() => setMenu(false)}><X size={20} /></button>
        </div>
        <nav className="mm-links" aria-label="Mobile">
          {NAV.map(([label, to]) => <NavLink key={label} to={to} className={active(to) ? 'active' : ''}>{label}<ArrowRight size={16} /></NavLink>)}
        </nav>
        <div className="mm-sub">
          {me ? (
            <>
              {me.role === 'seller' ? <Link to="/seller"><User size={18} /> Store dashboard</Link> : <>
                <Link to="/account"><User size={18} /> My account</Link>
                <Link to="/account?tab=orders"><Package size={18} /> Orders</Link>
              </>}
              <Link to="/wishlist"><Heart size={18} /> Wishlist {favs.length > 0 && `(${favs.length})`}</Link>
              <button onClick={() => { setMenu(false); askLogout(); }}><LogOut size={18} /> Log out</button>
            </>
          ) : (
            <>
              <Link to="/login"><User size={18} /> Log in</Link>
              <Link to="/register"><User size={18} /> Create account</Link>
              <Link to="/wishlist"><Heart size={18} /> Wishlist {favs.length > 0 && `(${favs.length})`}</Link>
            </>
          )}
          <ThemeToggle withLabel />
        </div>
        <p className="mm-brand">THINK FURTHER</p>
      </Drawer>

      <SearchOverlay open={search} onClose={() => setSearch(false)} />
      {logoutDialog}
    </>
  );
}

export function CartDrawer({open, onClose}) {
  const {lines, subtotal, setQty, shopify, delivery} = useApp();
  const nav = useNavigate();
  const go = to => { onClose(); nav(to); };
  return (
    <Drawer open={open} onClose={onClose} side="right" label="Shopping bag" className="cart-drawer">
      <div className="drawer-head">
        <h3>Your bag {lines.length > 0 && <span className="muted">({lines.reduce((a, l) => a + l.qty, 0)})</span>}</h3>
        <button className="icon-btn" aria-label="Close bag" onClick={onClose}><X size={20} /></button>
      </div>
      {!lines.length ? (
        <div className="drawer-empty">
          <ShoppingBag size={34} strokeWidth={1.3} />
          <p><b>Your bag is empty</b></p>
          <p className="muted">Find something you love in the collection.</p>
          <button className="btn" onClick={() => go('/shop')}>Shop the collection</button>
        </div>
      ) : (
        <>
          <ul className="drawer-lines">
            {lines.map(l => (
              <li key={l.i} className="line">
                <Link to={'/product/' + l.p.id} onClick={onClose}><ProductImage p={l.p} color={l.color} className="line-img" /></Link>
                <div className="line-info">
                  <Link to={'/product/' + l.p.id} onClick={onClose} className="line-name">{l.p.name}</Link>
                  <small className="muted">{l.color} · {l.size}</small>
                  <div className="line-row">
                    <Qty size="sm" value={l.qty} max={Math.max(l.max, 1)} onChange={q => setQty(l.i, q)} />
                    <button className="icon-btn sm" aria-label={`Remove ${l.p.name}`} onClick={() => setQty(l.i, 0)}><Trash2 size={15} /></button>
                  </div>
                </div>
                <b className="line-price">{egp(l.unit * l.qty)}</b>
              </li>
            ))}
          </ul>
          <div className="drawer-foot">
            <div className="sum-row"><span>Subtotal</span><b>{egp(subtotal)}</b></div>
            <p className="muted small">{shopify ? 'Delivery is calculated at checkout.' : <>Delivery ({egp(delivery.fee)}) is added at checkout.</>}</p>
            <button className="btn btn-block" onClick={() => go('/checkout')}>Checkout</button>
            <button className="btn btn-ghost btn-block" onClick={() => go('/cart')}>View bag</button>
          </div>
        </>
      )}
    </Drawer>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <Marquee className="footer-marquee" items={['Think further', 'odd fit', 'Local stores', 'One collection', 'Cash on delivery', 'Owned by ODD®']} speed={42} />
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo h={24} />
            <p className="muted">Clothing from the best local stores, gathered into one collection and delivered to your door.</p>
          </div>
          <div>
            <h4>Shop</h4>
            <Link to="/shop">All products</Link>
            {CATEGORIES.map(c => <Link key={c.id} to={'/shop?cat=' + c.id}>{c.name}</Link>)}
          </div>
          <div>
            <h4>Customer care</h4>
            <Link to="/account?tab=orders">Track an order</Link>
            <Link to="/account">My account</Link>
            <Link to="/returns">Returns &amp; exchanges</Link>
            <Link to="/size-guide">Size guide</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Shopping bag</Link>
          </div>
          <div>
            <h4>Company</h4>
            <Link to="/stores">Our stores</Link>
            <Link to={SELL_LINK}>Sell on odd fit</Link>
          </div>
        </div>
        <div className="signature">
          <RevealText as="p" className="slogan" text="THINK FURTHER" inView stagger={0.12} />
          <p className="owned">Owned &amp; Developed by <b>ODD<sup>®</sup></b></p>
        </div>
        <div className="footer-bottom">
          <span>© {year} odd fit. All rights reserved.</span>
          <span>Prices in Egyptian pounds (EGP)</span>
        </div>
      </div>
    </footer>
  );
}
