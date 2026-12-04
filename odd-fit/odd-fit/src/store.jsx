import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {AREAS,PRODUCTS,STORES} from './data.js';
import {SHIPPING_FEE} from './lib/format.js';
import {SHOPIFY,createCheckout,fetchCatalog as shopifyCatalog} from './shopify/client.js';
import * as api from './backend/api.js';
// Three data modes, picked from .env.local:
//   backend  — VITE_SUPABASE_URL set: odd fit's own database, accounts and orders (see BACKEND.md)
//   shopify  — VITE_SHOPIFY_STORE_DOMAIN set: Shopify catalogue and checkout (see SHOPIFY.md)
//   demo     — neither: sample data kept in this browser. Demo passwords are SHA-256 hashed in
//              localStorage, which is NOT real security; demo data never reaches the database.
const BE=api.BACKEND.enabled, SF=SHOPIFY.enabled, REMOTE=BE||SF;
export const MODE=BE?'backend':SF?'shopify':'demo';
const Ctx=createContext();
export const useApp=()=>useContext(Ctx);
const rd=(k,d,s=localStorage)=>{try{const v=s.getItem(k);return v?JSON.parse(v):d}catch{return d}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('oddfit:'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('');

export function AppProvider({children}){
  const [users,setUsers]=useState(()=>REMOTE?[]:rd('users',[]));
  const [stores,setStores]=useState(()=>REMOTE?[]:rd('stores',STORES));
  const [uid,setUid]=useState(()=>BE?null:rd('session',null)||rd('session',null,sessionStorage));
  const [products,setProducts]=useState(()=>REMOTE?[]:rd('products_v2',PRODUCTS));
  const [delivery,setDelivery]=useState({fee:SHIPPING_FEE,freeOver:null,areas:AREAS});
  // Catalogue state for the remote modes (Shopify / backend).
  const [catalog,setCatalog]=useState({status:REMOTE?'loading':'ready',accountUrl:null,error:null});
  const loadCatalog=()=>{if(!REMOTE)return;setCatalog(c=>({...c,status:'loading',error:null}));
    (BE?api.fetchCatalog():shopifyCatalog()).then(d=>{setProducts(d.products);setStores(d.stores);if(d.delivery)setDelivery(d.delivery);
      setCatalog({status:'ready',accountUrl:d.accountUrl||null,error:null})})
      .catch(e=>setCatalog(c=>({...c,status:'error',error:e.message})))};
  useEffect(()=>{loadCatalog()},[]);

  // Backend accounts: Supabase keeps the session; we load the profile on every sign-in change.
  const [profile,setProfile]=useState(null);
  const [authReady,setAuthReady]=useState(!BE);
  const [recovery,setRecovery]=useState(false);
  useEffect(()=>{if(!BE)return;
    const apply=async user=>{if(!user){setProfile(null);setUid(null);return}
      try{setProfile(await api.getProfile(user));setUid(user.id)}catch{setProfile(null);setUid(null)}};
    api.sb.auth.getSession().then(({data})=>apply(data.session?.user)).finally(()=>setAuthReady(true));
    const {data:sub}=api.sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY')setRecovery(true);
      if(ev==='SIGNED_IN'||ev==='SIGNED_OUT'||ev==='USER_UPDATED')setTimeout(()=>apply(s?.user),0)});
    return()=>sub.subscription.unsubscribe()},[]);

  const [orders,setOrders]=useState(()=>BE?[]:rd('orders',[]));
  const id=SF?'shopify':uid||'guest';
  const [cart,setCartS]=useState(()=>rd('cart_'+id,[]));
  const [favs,setFavsS]=useState(()=>rd('favorites_'+id,[]));
  const me=BE?profile:SF?null:users.find(u=>u.id===uid)||null;

  const refreshOrders=async()=>{if(!BE||!uid)return;try{setOrders(await api.fetchMyOrders(uid))}catch{}};
  useEffect(()=>{if(BE){if(uid)refreshOrders();else setOrders([])}},[uid]);

  // When a guest logs in, carry the guest bag and wishlist into the account (kept in this browser).
  const prevId=useRef(id);
  useEffect(()=>{const prev=prevId.current;prevId.current=id;
    let c=rd('cart_'+id,[]),f=rd('favorites_'+id,[]);
    if(prev==='guest'&&id!=='guest'){const gc=rd('cart_guest',[]),gf=rd('favorites_guest',[]);
      if(gc.length){gc.forEach(g=>{const k=c.findIndex(x=>x.pid===g.pid&&x.color===g.color&&x.size===g.size);c=k>=0?c.map((x,i)=>i===k?{...x,qty:x.qty+g.qty}:x):[...c,g]});wr('cart_'+id,c);wr('cart_guest',[])}
      if(gf.length){f=[...new Set([...f,...gf])];wr('favorites_'+id,f);wr('favorites_guest',[])}}
    setCartS(c);setFavsS(f)},[id]);
  // Demo accounts (demo mode only).
  useEffect(()=>{if(REMOTE||users.length)return;(async()=>{
    const u=[{id:'u_seller',name:'Street Store Owner',email:'seller@oddfit.com',phone:'01000000001',role:'seller',storeId:'street',pw:await sha('seller123')},
      {id:'u_cust',name:'Demo Customer',email:'customer@oddfit.com',phone:'01000000002',role:'customer',pw:await sha('customer123')}];
    setUsers(u);wr('users',u)})()},[]);

  const saveUsers=u=>{setUsers(u);wr('users',u)};
  const setCart=c=>{setCartS(c);wr('cart_'+id,c)};
  const setFavs=f=>{setFavsS(f);wr('favorites_'+id,f)};
  const session=(u,remember)=>{setUid(u.id);if(remember){wr('session',u.id);sessionStorage.removeItem('session')}else{sessionStorage.setItem('session',JSON.stringify(u.id));localStorage.removeItem('session')}};

  // ---- Accounts. Each returns {user} | {confirm:true} | {error}. ----
  const register=async({name,email,phone,password,role})=>{
    if(BE){try{const r=await api.signUp({name,email,phone,password});
      if(r.confirm)return{confirm:true};return{user:await api.getProfile(r.user)}}catch(e){return{error:e.message}}}
    if(users.some(u=>u.email.toLowerCase()===email.toLowerCase()))return{error:'An account with this email already exists. Log in instead.'};
    const uidN='u_'+Date.now(),u={id:uidN,name:name.trim(),email:email.trim(),phone,role,pw:await sha(password)};
    if(role==='seller'){u.storeId='s_'+uidN;const s=[...stores,{id:u.storeId,name:u.name+"'s Store",desc:'New store on odd fit'}];setStores(s);wr('stores',s)}
    saveUsers([...users,u]);session(u,true);return{user:u};
  };
  const login=async(email,password,remember=true)=>{
    if(BE){try{const user=await api.signIn(email,password);const p=await api.getProfile(user);setProfile(p);setUid(user.id);return{user:p}}catch(e){return{error:e.message}}}
    const u=users.find(x=>x.email.toLowerCase()===email.toLowerCase());
    if(!u||u.pw!==await sha(password))return{error:'Email or password is incorrect.'};
    session(u,remember);return{user:u};
  };
  const logout=()=>{if(BE){api.signOut();setProfile(null)}setUid(null);localStorage.removeItem('session');sessionStorage.removeItem('session')};
  // Returns {error} | {notice} | {}.
  const updateProfile=async p=>{if(!me)return{};
    if(BE){try{const r=await api.saveProfile(me.id,p,me.email);setProfile({...me,name:p.name,phone:p.phone});return r}catch(e){return{error:e.message}}}
    if(p.email&&users.some(u=>u.id!==me.id&&u.email.toLowerCase()===p.email.toLowerCase()))return{error:'That email is already used.'};
    saveUsers(users.map(u=>u.id===me.id?{...u,...p}:u));return{}};
  const resetPassword=async(email,password)=>{const u=users.find(x=>x.email.toLowerCase()===email.toLowerCase());if(!u)return false;const h=await sha(password);saveUsers(users.map(x=>x.id===u.id?{...x,pw:h}:x));return true};
  const hasEmail=email=>users.some(u=>u.email.toLowerCase()===email.toLowerCase());
  const sendReset=email=>api.sendReset(email);
  const setNewPassword=async pw=>{await api.setPassword(pw);setRecovery(false)};

  // ---- Bag ----
  const lines=cart.map((c,i)=>{const p=products.find(x=>x.id===c.pid),v=p?.variants?.[c.color+'|'+c.size];
    return{...c,i,p,v,unit:v?v.price:p?.price,max:v?v.qty:p?.stock}}).filter(l=>l.p&&(!l.p.variants||l.v));
  const groups=stores.map(s=>({store:s,items:lines.filter(l=>l.p.store===s.id)})).filter(g=>g.items.length);
  const subtotal=lines.reduce((a,l)=>a+l.unit*l.qty,0);
  const shipping=!lines.length||SF?0:delivery.freeOver!=null&&subtotal>=delivery.freeOver?0:delivery.fee;
  // Remote modes: drop bag items whose product or colour/size no longer exists.
  useEffect(()=>{if(!REMOTE||catalog.status!=='ready')return;
    const keep=cart.filter(c=>products.find(p=>p.id===c.pid)?.variants?.[c.color+'|'+c.size]);
    if(keep.length!==cart.length)setCart(keep)},[catalog.status,products]);
  const startCheckout=()=>createCheckout(lines.map(l=>({variantId:l.v.id,qty:l.qty})));
  const addToCart=({pid,color,size,qty})=>{const k=cart.findIndex(c=>c.pid===pid&&c.color===color&&c.size===size);
    setCart(k>=0?cart.map((c,i)=>i===k?{...c,qty:c.qty+qty}:c):[...cart,{pid,color,size,qty}])};
  const setQty=(i,q)=>setCart(q<1?cart.filter((_,x)=>x!==i):cart.map((c,x)=>x===i?{...c,qty:q}:c));
  const clearCart=()=>setCart([]);
  const toggleFav=pid=>setFavs(favs.includes(pid)?favs.filter(x=>x!==pid):[...favs,pid]);

  // ---- Orders. placeOrder resolves to {id}; in backend mode it throws a readable error. ----
  const placeOrder=async(addr,pay,ship)=>{
    if(BE){try{const oid=await api.placeOrder(lines,addr);setCart([]);await refreshOrders();loadCatalog();return{id:oid}}
      catch(e){loadCatalog();throw e}}
    const o={id:Math.max(1041,...orders.map(x=>x.id))+1,userId:me.id,date:new Date().toISOString(),
      items:lines.map(l=>({pid:l.pid,name:l.p.name,store:l.p.store,price:l.p.price,color:l.color,size:l.size,qty:l.qty})),
      subtotal,ship,total:subtotal+ship,pay,paid:pay==='Cash on Delivery'?'Unpaid':'Paid',addr,status:'Pending'};
    const n=[o,...orders];setOrders(n);wr('orders',n);
    const pr=products.map(p=>{const l=lines.filter(x=>x.pid===p.id).reduce((a,x)=>a+x.qty,0);return l?{...p,stock:Math.max(0,p.stock-l)}:p});
    setProducts(pr);wr('products_v2',pr);setCart([]);return o;
  };
  const cancelOrder=async oid=>{await api.cancelOrder(oid);await refreshOrders();loadCatalog()};
  const setStatus=(oid,status)=>{if(BE)return false;const o=orders.find(x=>x.id===oid);if(!o||!me)return false;
    const ok=me.role==='seller'?o.items.some(i=>i.store===me.storeId):o.userId===me.id;if(!ok)return false;
    const n=orders.map(x=>x.id===oid?{...x,status}:x);setOrders(n);wr('orders',n);return true};
  const saveProduct=p=>{if(me?.role!=='seller')return false;
    if(p.id&&products.find(x=>x.id===p.id)?.store!==me.storeId)return false;
    const full={rating:4.5,tags:[],desc:'Soft fabric, true to size. Machine wash cold.',...p,store:me.storeId,id:p.id||Math.max(0,...products.map(x=>x.id))+1};
    const n=p.id?products.map(x=>x.id===p.id?full:x):[...products,full];setProducts(n);wr('products_v2',n);return true};
  const deleteProduct=pid=>{if(products.find(x=>x.id===pid)?.store!==me?.storeId)return false;const n=products.filter(x=>x.id!==pid);setProducts(n);wr('products_v2',n);return true};

  return <Ctx.Provider value={{mode:MODE,backend:BE,shopify:SF,catalog,loadCatalog,startCheckout,authReady,recovery,me,users,stores,products,orders,refreshOrders,cart,favs,lines,groups,subtotal,shipping,delivery,
    register,login,logout,updateProfile,resetPassword,hasEmail,sendReset,setNewPassword,addToCart,setQty,clearCart,toggleFav,placeOrder,cancelOrder,setStatus,saveProduct,deleteProduct}}>{children}</Ctx.Provider>;
}
