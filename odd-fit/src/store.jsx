import {createContext,useContext,useEffect,useState} from 'react';
import {PRODUCTS,STORES} from './data.js';
// Frontend-only demo auth: passwords are SHA-256 hashed in LocalStorage. NOT production security.
// Replace login/register/etc. with real backend calls (JWT, HTTP-only cookies) later.
const Ctx=createContext();
export const useApp=()=>useContext(Ctx);
const rd=(k,d,s=localStorage)=>{try{const v=s.getItem(k);return v?JSON.parse(v):d}catch{return d}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('oddfit:'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const OK=/^\S+@\S+\.\S+$/;

export function AppProvider({children}){
  const [users,setUsers]=useState(()=>rd('users',[]));
  const [stores,setStores]=useState(()=>rd('stores',STORES));
  const [uid,setUid]=useState(()=>rd('session',null)||rd('session',null,sessionStorage));
  const [products,setProducts]=useState(()=>rd('products_v2',PRODUCTS));
  const [orders,setOrders]=useState(()=>rd('orders',[]));
  const id=uid||'guest';
  const [cart,setCartS]=useState(()=>rd('cart_'+id,[]));
  const [favs,setFavsS]=useState(()=>rd('favorites_'+id,[]));
  const me=users.find(u=>u.id===uid)||null;

  useEffect(()=>{setCartS(rd('cart_'+id,[]));setFavsS(rd('favorites_'+id,[]))},[id]);
  useEffect(()=>{if(users.length)return;(async()=>{
    const u=[{id:'u_seller',name:'Street Store Owner',email:'seller@oddfit.com',phone:'01000000001',role:'seller',storeId:'street',pw:await sha('seller123')},
      {id:'u_cust',name:'Demo Customer',email:'customer@oddfit.com',phone:'01000000002',role:'customer',pw:await sha('customer123')}];
    setUsers(u);wr('users',u)})()},[]);

  const saveUsers=u=>{setUsers(u);wr('users',u)};
  const setCart=c=>{setCartS(c);wr('cart_'+id,c)};
  const setFavs=f=>{setFavsS(f);wr('favorites_'+id,f)};
  const session=(u,remember)=>{setUid(u.id);if(remember){wr('session',u.id);sessionStorage.removeItem('session')}else{sessionStorage.setItem('session',JSON.stringify(u.id));localStorage.removeItem('session')}};

  const register=async({name,email,phone,password,role})=>{
    if(users.some(u=>u.email.toLowerCase()===email.toLowerCase()))return{error:'An account with this email already exists. Log in instead.'};
    const uidN='u_'+Date.now(),u={id:uidN,name:name.trim(),email:email.trim(),phone,role,pw:await sha(password)};
    if(role==='seller'){u.storeId='s_'+uidN;const s=[...stores,{id:u.storeId,name:u.name+"'s Store",desc:'New store on odd fit'}];setStores(s);wr('stores',s)}
    saveUsers([...users,u]);session(u,true);return{user:u};
  };
  const login=async(email,password,remember=true)=>{
    const u=users.find(x=>x.email.toLowerCase()===email.toLowerCase());
    if(!u||u.pw!==await sha(password))return{error:'Email or password is incorrect.'};
    session(u,remember);return{user:u};
  };
  const logout=()=>{setUid(null);localStorage.removeItem('session');sessionStorage.removeItem('session')};
  const updateProfile=p=>{if(!me)return;if(p.email&&users.some(u=>u.id!==me.id&&u.email.toLowerCase()===p.email.toLowerCase()))return'That email is already used.';saveUsers(users.map(u=>u.id===me.id?{...u,...p}:u))};
  const resetPassword=async(email,password)=>{const u=users.find(x=>x.email.toLowerCase()===email.toLowerCase());if(!u)return false;const h=await sha(password);saveUsers(users.map(x=>x.id===u.id?{...x,pw:h}:x));return true};
  const hasEmail=email=>users.some(u=>u.email.toLowerCase()===email.toLowerCase());

  const lines=cart.map((c,i)=>({...c,i,p:products.find(p=>p.id===c.pid)})).filter(l=>l.p);
  const groups=stores.map(s=>({store:s,items:lines.filter(l=>l.p.store===s.id)})).filter(g=>g.items.length);
  const subtotal=lines.reduce((a,l)=>a+l.p.price*l.qty,0);
  const addToCart=({pid,color,size,qty})=>{const k=cart.findIndex(c=>c.pid===pid&&c.color===color&&c.size===size);
    setCart(k>=0?cart.map((c,i)=>i===k?{...c,qty:c.qty+qty}:c):[...cart,{pid,color,size,qty}])};
  const setQty=(i,q)=>setCart(q<1?cart.filter((_,x)=>x!==i):cart.map((c,x)=>x===i?{...c,qty:q}:c));
  const toggleFav=pid=>setFavs(favs.includes(pid)?favs.filter(x=>x!==pid):[...favs,pid]);

  const placeOrder=(addr,pay,ship)=>{
    const o={id:Math.max(1041,...orders.map(x=>x.id))+1,userId:me.id,date:new Date().toISOString(),
      items:lines.map(l=>({pid:l.pid,name:l.p.name,store:l.p.store,price:l.p.price,color:l.color,size:l.size,qty:l.qty})),
      subtotal,ship,total:subtotal+ship,pay,paid:pay==='Cash on Delivery'?'Unpaid':'Paid',addr,status:'Pending'};
    const n=[o,...orders];setOrders(n);wr('orders',n);
    const pr=products.map(p=>{const l=lines.filter(x=>x.pid===p.id).reduce((a,x)=>a+x.qty,0);return l?{...p,stock:Math.max(0,p.stock-l)}:p});
    setProducts(pr);wr('products_v2',pr);setCart([]);return o;
  };
  const setStatus=(oid,status)=>{const o=orders.find(x=>x.id===oid);if(!o||!me)return false;
    const ok=me.role==='seller'?o.items.some(i=>i.store===me.storeId):o.userId===me.id;if(!ok)return false;
    const n=orders.map(x=>x.id===oid?{...x,status}:x);setOrders(n);wr('orders',n);return true};
  const saveProduct=p=>{if(me?.role!=='seller')return false;
    if(p.id&&products.find(x=>x.id===p.id)?.store!==me.storeId)return false;
    const full={rating:4.5,tags:[],desc:'Soft fabric, true to size. Machine wash cold.',...p,store:me.storeId,id:p.id||Math.max(0,...products.map(x=>x.id))+1};
    const n=p.id?products.map(x=>x.id===p.id?full:x):[...products,full];setProducts(n);wr('products_v2',n);return true};
  const deleteProduct=pid=>{if(products.find(x=>x.id===pid)?.store!==me?.storeId)return false;const n=products.filter(x=>x.id!==pid);setProducts(n);wr('products_v2',n);return true};

  return <Ctx.Provider value={{me,users,stores,products,orders,cart,favs,lines,groups,subtotal,register,login,logout,updateProfile,resetPassword,hasEmail,addToCart,setQty,toggleFav,placeOrder,setStatus,saveProduct,deleteProduct}}>{children}</Ctx.Provider>;
}
