import {useState} from 'react';
import {Route,Routes,useLocation,Navigate} from 'react-router-dom';
import {motion} from 'framer-motion';
import {Toaster} from 'react-hot-toast';
import {Sparkles} from 'lucide-react';
import {AppProvider} from './store.jsx';
import {Nav,Footer,CartDrawer,Chat} from './ui.jsx';
import {Home,Stores,Shop,Product,Checkout,Track,Auth,Forgot,Profile,Seller,Protected} from './pages.jsx';

export default function App(){
  const [cart,setCart]=useState(false),[chat,setChat]=useState(false),[seed,setSeed]=useState(null),loc=useLocation();
  const ask=(q,voice)=>{setSeed({q,voice,t:Date.now()});setChat(true)};
  const dash=loc.pathname.startsWith('/seller');
  return <AppProvider>
    <Toaster position="top-center" toastOptions={{style:{background:'#171717',color:'#fff',border:'1px solid #292929'}}}/>
    {!dash&&<Nav openCart={()=>setCart(true)}/>}
    <motion.div key={loc.pathname} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} transition={{duration:.25}}>
      <Routes>
        <Route path="/" element={<Home ask={ask}/>}/><Route path="/stores" element={<Stores/>}/><Route path="/shop" element={<Shop/>}/><Route path="/product/:id" element={<Product/>}/>
        <Route path="/login" element={<Auth mode="login"/>}/><Route path="/register" element={<Auth mode="register"/>}/><Route path="/forgot-password" element={<Forgot/>}/>
        <Route path="/checkout" element={<Protected role="customer"><Checkout/></Protected>}/><Route path="/order/:id" element={<Protected role="customer"><Track/></Protected>}/>
        <Route path="/profile" element={<Protected role="customer"><Profile/></Protected>}/><Route path="/my-orders" element={<Navigate to="/profile#orders" replace/>}/>
        <Route path="/seller/*" element={<Protected role="seller"><Seller/></Protected>}/><Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes></motion.div>
    {!dash&&<Footer/>}
    {!dash&&!chat&&<button className="fab" onClick={()=>ask('')}><Sparkles size={16}/> Ask AI</button>}
    <CartDrawer open={cart} onClose={()=>setCart(false)}/><Chat open={chat} onClose={()=>setChat(false)} seed={seed}/>
  </AppProvider>;
}
