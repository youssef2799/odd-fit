// Pages used only when the shop runs on Shopify (VITE_SHOPIFY_STORE_DOMAIN is set).
import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {Lock, RefreshCw} from 'lucide-react';
import {useApp} from '../store.jsx';
import {Empty} from '../components/ui.jsx';

/** Hands the bag to Shopify's secure checkout (delivery, cash on delivery, order confirmation). */
export function ShopifyCheckout() {
  const {lines, startCheckout, catalog} = useApp();
  const [error, setError] = useState(null);
  const started = useRef(false);
  const go = () => {
    setError(null);
    startCheckout().then(url => window.location.assign(url)).catch(e => { started.current = false; setError(e.message); });
  };
  useEffect(() => {
    if (catalog.status !== 'ready' || !lines.length || started.current) return;
    started.current = true;
    go();
  }, [catalog.status, lines.length]);

  if (catalog.status === 'ready' && !lines.length) {
    return <main className="container page"><Empty level="h1" title="Your bag is empty" text="Add something to your bag before checking out." action={<Link to="/shop" className="btn">Continue shopping</Link>} /></main>;
  }
  return (
    <main className="container page">
      <Empty level="h1" icon={error ? undefined : Lock}
        title={error ? 'We couldn’t open checkout' : 'Opening secure checkout…'}
        text={error ? `${error} Please try again.` : 'You’ll enter your delivery details and confirm cash on delivery on the next page.'}
        action={error ? <div className="btn-row"><button className="btn" onClick={go}><RefreshCw size={16} /> Try again</button><Link to="/cart" className="btn btn-ghost">Back to bag</Link></div> : null} />
    </main>
  );
}

/** Customer accounts (login, sign-up, orders, details) are hosted by Shopify. */
export function AccountRedirect() {
  const {catalog} = useApp();
  useEffect(() => { if (catalog.accountUrl) window.location.assign(catalog.accountUrl); }, [catalog.accountUrl]);
  const failed = catalog.status !== 'loading' && !catalog.accountUrl;
  return (
    <main className="container page">
      <Empty level="h1" title={failed ? 'Accounts are unavailable right now' : 'Opening your account…'}
        text={failed ? 'Please try again in a moment.' : 'Sign in, see your orders and manage your details on our secure account page.'}
        action={failed ? <Link to="/" className="btn">Back to home</Link> : null} />
    </main>
  );
}

/** Thin notice while the collection loads, or when the shop’s server can’t be reached (Shopify or own backend). */
export function CatalogStatus() {
  const {mode, catalog, loadCatalog} = useApp();
  if (mode === 'demo' || catalog.status === 'ready') return null;
  return (
    <div className={'catalog-status ' + catalog.status} role="status">
      {catalog.status === 'loading'
        ? <span>Loading the collection…</span>
        : <><span>We couldn’t load the collection. Check your connection.</span><button className="link-plain" onClick={loadCatalog}><RefreshCw size={14} /> Retry</button></>}
    </div>
  );
}
