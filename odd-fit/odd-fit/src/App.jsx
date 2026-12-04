import {useEffect, useState} from 'react';
import {Navigate, Route, Routes, useLocation} from 'react-router-dom';
import {Toaster} from 'react-hot-toast';
import {Sparkles} from 'lucide-react';
import {AppProvider} from './store.jsx';
import {CartDrawer, Footer, Header} from './components/layout.jsx';
import {Chat} from './components/Chat.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Order from './pages/Order.jsx';
import Account, {Wishlist} from './pages/Account.jsx';
import Seller from './pages/Seller.jsx';
import {Auth, Forgot, ResetPassword} from './pages/Auth.jsx';
import Returns from './pages/Returns.jsx';
import {NotFound, Protected, SizeGuidePage, StorePage, Stores} from './pages/Misc.jsx';
import {Intro, PageTransition, ScrollProgress} from './components/motion.jsx';
import {AccountRedirect, CatalogStatus, ShopifyCheckout} from './pages/ShopifyPages.jsx';
import {SHOPIFY} from './shopify/client.js';
import {BACKEND} from './backend/api.js';

// With Shopify, checkout and customer accounts are Shopify's own pages, and the seller panel is retired
// (the ODD team manages products in Shopify admin).
// With the own backend, the demo seller panel is retired too: stores and products are managed by the ODD team.
const SF = SHOPIFY.enabled;
const BE = BACKEND.enabled;

function ScrollToTop() {
  const {pathname, hash} = useLocation();
  useEffect(() => { if (!hash) window.scrollTo({top: 0, left: 0, behavior: 'instant'}); }, [pathname, hash]);
  return null;
}

export default function App() {
  const [cart, setCart] = useState(false);
  const [chat, setChat] = useState(false);
  const [seed, setSeed] = useState(null);
  const loc = useLocation();
  const ask = (q, voice) => { setSeed({q, voice, t: Date.now()}); setChat(true); };
  const dash = loc.pathname.startsWith('/seller');
  const bare = dash || ['/login', '/register', '/forgot-password', '/reset-password'].includes(loc.pathname);

  return (
    <AppProvider>
      <a href="#main" className="skip">Skip to content</a>
      <ScrollToTop />
      <Intro />
      <ScrollProgress />
      <Toaster position="top-center" toastOptions={{className: 'toast', duration: 2600}} />
      {!dash && <Header openCart={() => setCart(true)} />}
      <CatalogStatus />
      <PageTransition>
        <Routes>
          <Route path="/" element={<Home ask={ask} />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/stores" element={<Stores />} />
          <Route path="/stores/:id" element={<StorePage />} />
          <Route path="/returns" element={<Returns />} />
          <Route path="/product/:id" element={<Product openCart={() => setCart(true)} />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/size-guide" element={<SizeGuidePage />} />
          <Route path="/login" element={SF ? <AccountRedirect /> : <Auth mode="login" />} />
          <Route path="/register" element={SF ? <AccountRedirect /> : <Auth mode="register" />} />
          <Route path="/forgot-password" element={SF ? <AccountRedirect /> : <Forgot />} />
          <Route path="/reset-password" element={BE ? <ResetPassword /> : <Navigate to="/forgot-password" replace />} />
          <Route path="/checkout" element={SF ? <ShopifyCheckout /> : <Protected role="customer"><Checkout /></Protected>} />
          <Route path="/order/:id" element={SF ? <AccountRedirect /> : <Protected role="customer"><Order /></Protected>} />
          <Route path="/account" element={SF ? <AccountRedirect /> : <Protected role="customer"><Account /></Protected>} />
          <Route path="/profile" element={<Navigate to="/account" replace />} />
          <Route path="/my-orders" element={<Navigate to="/account?tab=orders" replace />} />
          <Route path="/seller/*" element={SF || BE ? <Navigate to="/" replace /> : <Protected role="seller"><Seller /></Protected>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </PageTransition>
      {!bare && <Footer />}
      {!dash && !chat && <button className="fab" onClick={() => ask('')} aria-label="Open style assistant"><Sparkles size={18} /><span>Ask AI</span></button>}
      <CartDrawer open={cart} onClose={() => setCart(false)} />
      <Chat open={chat} onClose={() => setChat(false)} seed={seed} />
    </AppProvider>
  );
}
