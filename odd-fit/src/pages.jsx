import {useState,useEffect} from 'react';
import {Link,Navigate,useLocation,useNavigate,useParams,useSearchParams} from 'react-router-dom';
import {Mic,Eye,EyeOff,Star,Plus} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from './store.jsx';
import {AREAS,sizesFor,reviewsFor} from './data.js';
import {ProductCard,Pic,Field,Logo,SW,egp} from './ui.jsx';

export function Protected({role,children}){
  const {me}=useApp();const loc=useLocation();
  if(!me)return <Navigate to="/login" state={{from:loc.pathname}} replace/>;
  if(role&&me.role!==role)return <Navigate to={me.role==='seller'?'/seller':'/'} replace/>;
  return children;
}
const SORTS={new:(a,b)=>b.id-a.id,low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,pop:(a,b)=>b.rating-a.rating};
const SortSel=({v,set})=><label className="row g sm mu">Sort by<select value={v} onChange={e=>set(e.target.value)}><option value="new">Newest</option><option value="pop">Popularity</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>;
const Initial=({s})=><span className="ini">{s.name[0]}</span>;

export function Home({ask}){
  const {products,stores}=useApp();const [q,setQ]=useState(''),[sort,setSort]=useState('new');
  const list=[...products].sort(SORTS[sort]).slice(0,8);
  const cats=[['women','Women','Dresses, tops, abayas'],['men','Men','Shirts, jeans, jackets'],['kids','Kids','Everyday and school'],['shoes','Shoes','Sneakers and sandals'],['accessories','Accessories','Bags, belts, caps']];
  return <main>
    <section className="wrap hero"><div><p className="mu sm">One marketplace, every local store</p><h1>Wear it the way you describe it.</h1>
      <p className="mu lead">Tell us the look, the color or the occasion. We search every store at once and bring it to your door inside the governorate.</p>
      <form className="search" onSubmit={e=>{e.preventDefault();ask(q)}}><input value={q} onChange={e=>setQ(e.target.value)} dir="auto" placeholder="Describe what you want to wear" aria-label="Describe what you want to wear"/>
        <button type="button" className="ic" aria-label="Voice search" onClick={()=>ask('',true)}><Mic size={16}/></button><button className="btn sm">Find it</button></form>
      <div className="chips">{['Black oversized hoodie under 800','Linen shirt for summer','Something to wear to a wedding'].map(c=><button key={c} onClick={()=>ask(c)}>{c}</button>)}</div></div>
      <div className="tile"><img src="/logo.png" alt="odd fit logo"/></div></section>
    <section className="wrap sec"><h2>Shop by category</h2><div className="grid5">{cats.map(([k,t,d])=><Link key={k} to={'/shop?cat='+k} className="cat"><b>{t}</b><span className="mu sm">{d}</span></Link>)}</div></section>
    <section className="band"><div className="wrap sec"><div className="row sb"><h2>Stores on odd fit</h2><Link to="/stores" className="u sm">See all stores</Link></div>
      <div className="grid3">{stores.slice(0,3).map(s=><Link key={s.id} to={'/shop?store='+s.id} className="store"><Initial s={s}/><div><b>{s.name}</b><br/><span className="mu sm">{s.desc}</span></div></Link>)}</div></div></section>
    <section className="wrap sec"><div className="row sb"><h2>New arrivals</h2><SortSel v={sort} set={setSort}/></div><div className="grid4">{list.map(p=><ProductCard key={p.id} p={p}/>)}</div></section>
  </main>;
}

export function Stores(){
  const {stores,products}=useApp();
  return <main className="wrap sec"><h1 className="h1s">Stores</h1><div className="grid3">{stores.map(s=>{const ps=products.filter(p=>p.store===s.id);const r=ps.length?(ps.reduce((a,p)=>a+p.rating,0)/ps.length).toFixed(1):'New';
    return <div key={s.id} className="store col"><div className="row g"><Initial s={s}/><div><b>{s.name}</b><br/><span className="mu sm">{s.desc}</span></div></div>
      <div className="row sb sm mu"><span>{ps.length} products</span><span><Star size={12}/> {r}</span></div><Link to={'/shop?store='+s.id} className="btn ghost sm">Explore store</Link></div>})}</div></main>;
}

export function Shop(){
  const {products,stores}=useApp();const [sp,setSp]=useSearchParams();const [q,setQ]=useState(''),[sort,setSort]=useState('pop');
  const cat=sp.get('cat')||'',sid=sp.get('store')||'',st=stores.find(s=>s.id===sid);
  const list=products.filter(p=>(!cat||p.cat===cat)&&(!sid||p.store===sid)&&(p.name+' '+p.tags.join(' ')).toLowerCase().includes(q.toLowerCase())).sort(SORTS[sort]);
  const set=(k,v)=>{const n=new URLSearchParams(sp);v?n.set(k,v):n.delete(k);setSp(n)};
  return <main className="wrap sec">
    {st?<div className="banner"><Initial s={st}/><div><h1 className="h1s">{st.name}</h1><p className="mu">{st.desc}</p></div></div>:<h1 className="h1s">{cat?cat[0].toUpperCase()+cat.slice(1):'All products'}</h1>}
    <div className="row g wrapf"><input className="in" value={q} onChange={e=>setQ(e.target.value)} placeholder={st?'Search in '+st.name:'Search products'} aria-label="Search products"/>
      <select value={cat} onChange={e=>set('cat',e.target.value)} aria-label="Category"><option value="">All categories</option>{['women','men','kids','shoes','accessories'].map(c=><option key={c} value={c}>{c[0].toUpperCase()+c.slice(1)}</option>)}</select><SortSel v={sort} set={setSort}/></div>
    {list.length?<div className="grid4">{list.map(p=><ProductCard key={p.id} p={p}/>)}</div>:<p className="mu">No products match. Clear a filter or try another search.</p>}</main>;
}

const REVIEWS=[['Mona S.',5,'Fits well and the fabric feels good after washing.'],['Karim A.',4,'Arrived on time. Runs slightly large, so size down if unsure.']];
export const Product=()=>{const {id}=useParams();return <ProductView key={id} id={+id}/>};
function ProductView({id}){
  const {products,stores,addToCart,favs,toggleFav}=useApp();const p=products.find(x=>x.id===id);
  const [color,setColor]=useState(null),[size,setSize]=useState(null),[qty,setQty]=useState(1);
  if(!p)return <main className="wrap sec"><p>Product not found. <Link to="/shop" className="u">Back to shop</Link></p></main>;
  const st=stores.find(s=>s.id===p.store),similar=products.filter(x=>x.type===p.type&&x.id!==p.id).slice(0,4);
  const add=()=>{if(!color||!size){toast.error('Choose a color and a size first.');return}addToCart({pid:p.id,color,size,qty});toast.success('Added to your bag')};
  return <main className="wrap sec"><p className="mu sm">{p.cat} / {p.type} / {p.name}</p>
    <div className="pd"><div><Pic p={p} color={color||p.colors[0]} cls="big"/><div className="thumbs">{p.colors.map(c=><button key={c} aria-label={'Show '+c} onClick={()=>setColor(c)} className={'th'+((color||p.colors[0])===c?' sel':'')}><Pic p={p} color={c} cls="sm"/></button>)}</div></div>
      <div className="col"><Link to={'/shop?store='+p.store} className="u sm">{st?.name}</Link><h1>{p.name}</h1><h2>{egp(p.price)}</h2>
        <p className="mu"><Star size={13}/> {p.rating} from {p.reviews} customer reviews</p><p className="mu">{p.desc}</p>
        <b>Color: <span className="mu">{color||'Select'}</span></b><div className="row g">{p.colors.map(c=><button key={c} aria-label={c} aria-pressed={color===c} className={'sw'+(color===c?' on':'')} style={{background:SW[c]}} onClick={()=>setColor(c)}/>)}</div>
        <b>Size</b><div className="row g wrapf">{p.sizes.map(s=><button key={s} aria-pressed={size===s} className={'chip'+(size===s?' on':'')} onClick={()=>setSize(s)}>{s}</button>)}</div>
        <p className="mu sm">{p.stock?`${p.stock} in stock`:'Out of stock'}</p>
        <div className="row g"><div className="qty big"><button aria-label="Decrease" onClick={()=>setQty(Math.max(1,qty-1))}>-</button>{qty}<button aria-label="Increase" onClick={()=>setQty(Math.min(p.stock||1,qty+1))}>+</button></div>
          <button className="btn grow" disabled={!p.stock} onClick={add}>{p.stock?'Add to cart':'Out of stock'}</button>
          <button className="btn ghost" onClick={()=>toggleFav(p.id)}>{favs.includes(p.id)?'Saved':'Save'}</button></div>
        <div className="box"><b>Delivery inside the governorate</b><p className="mu sm">Pay with Visa, Apple Pay or Cash on Delivery. The shipping fee is added at checkout.</p></div></div></div>
    <h2 className="sec2">Rate and review</h2><div className="grid3">{reviewsFor(p).map(([n,r,t])=><div className="box" key={n}><b>{n}</b><p className="mu sm">{'★'.repeat(r)}</p><p className="mu">{t}</p></div>)}</div>
    {similar.length>0&&<><h2 className="sec2">Similar products</h2><div className="grid4">{similar.map(x=><ProductCard key={x.id} p={x}/>)}</div></>}</main>;
}

export function Checkout(){
  const {me,lines,groups,subtotal,placeOrder}=useApp();const nav=useNavigate();
  const [f,setF]=useState({name:me.name,phone:me.phone,email:me.email,area:'',street:'',notes:''}),[pay,setPay]=useState('Visa'),[er,setEr]=useState({});
  const ship=lines.length?40:0,up=k=>e=>setF({...f,[k]:e.target.value});
  if(!lines.length)return <main className="wrap sec"><h1 className="h1s">Checkout</h1><p className="mu">Your bag is empty. <Link to="/shop" className="u">Continue shopping</Link></p></main>;
  const submit=e=>{e.preventDefault();const x={};
    if(f.name.trim().length<2)x.name='Enter your full name';if(!/^01\d{9}$/.test(f.phone))x.phone='Enter an 11-digit mobile number';
    if(!/^\S+@\S+\.\S+$/.test(f.email))x.email='Enter a valid email';if(!f.area)x.area='Choose your area';if(!f.street.trim())x.street='Enter your street';
    setEr(x);if(Object.keys(x).length){toast.error('Fix the highlighted fields.');return}
    const o=placeOrder(f,pay,ship);toast.success('Order placed');nav('/order/'+o.id)};
  return <main className="wrap sec"><h1 className="h1s">Checkout</h1><form className="co" onSubmit={submit} noValidate><div className="col">
    <h2>Your bag</h2>{groups.map(g=><div className="box" key={g.store.id}><small className="mu">{g.store.name}</small>{g.items.map(l=><div className="line" key={l.i}><Pic p={l.p} color={l.color} cls="sm"/><div className="grow"><b>{l.p.name}</b><small className="mu">{l.color} / {l.size} / Qty {l.qty}</small></div><b>{egp(l.p.price*l.qty)}</b></div>)}</div>)}
    <h2>Delivery address</h2><div className="two"><Field label="Full name" err={er.name}><input className="in" value={f.name} onChange={up('name')}/></Field><Field label="Phone number" err={er.phone}><input className="in" inputMode="tel" value={f.phone} onChange={up('phone')} placeholder="Phone for the courier"/></Field>
      <Field label="Email" err={er.email}><input className="in" value={f.email} onChange={up('email')}/></Field><Field label="Area" err={er.area}><select className="in" value={f.area} onChange={up('area')}><option value="">Choose your area</option>{AREAS.map(a=><option key={a}>{a}</option>)}</select></Field></div>
    <Field label="Street, building and landmark" err={er.street}><input className="in" value={f.street} onChange={up('street')} placeholder="Street, building, floor, nearby landmark"/></Field>
    <Field label="Delivery instructions (optional)"><input className="in" value={f.notes} onChange={up('notes')}/></Field>
    <h2>Payment method</h2>{[['Visa','Pay now with your card'],['Apple Pay','Pay now with your Apple device'],['Cash on Delivery','Pay the courier when your order arrives']].map(([n,d])=><label key={n} className={'opt'+(pay===n?' on':'')}><input type="radio" name="pay" checked={pay===n} onChange={()=>setPay(n)}/><span><b>{n}</b><br/><small className="mu">{d}</small></span></label>)}
    <p className="mu sm">Demo only: no real payment is taken and no card details are collected.</p></div>
    <aside className="box sum"><h2>Order summary</h2><div className="row sb mu"><span>Subtotal</span><span>{egp(subtotal)}</span></div><div className="row sb mu"><span>Shipping</span><span>{egp(ship)}</span></div>
      <div className="row sb tot"><b>Total</b><b>{egp(subtotal+ship)}</b></div><button className="btn full">Pay and place order</button></aside></form></main>;
}

const STEPS=[['Pending','We received your order'],['Confirmed','The stores confirmed your items'],['Out for delivery','The courier is on the way'],['Delivered','Rate your items after you try them']];
export function Track(){
  const {id}=useParams();const {orders,me,setStatus,stores}=useApp();const o=orders.find(x=>x.id===+id&&x.userId===me.id);
  if(!o)return <main className="wrap sec"><p>We could not find that order. <Link to="/profile#orders" className="u">See your orders</Link></p></main>;
  const k=STEPS.findIndex(s=>s[0]===o.status),n=o.items.reduce((a,i)=>a+i.qty,0),ns=new Set(o.items.map(i=>i.store)).size;
  return <main className="wrap sec narrow"><div className="row sb"><p className="mu">Order #{o.id} · {new Date(o.date).toLocaleDateString()}</p><Link to="/shop" className="u sm">Continue shopping</Link></div>
    <h1 className="h1s">{k===3?'Your order was delivered':k===2?'Your order is out for delivery':k===1?'Your order is confirmed':'We received your order'}</h1>
    <div className="box"><ol className="tl">{STEPS.map(([t,d],i)=><li key={t} className={i<k?'done':i===k?'cur':''}><b>{t}</b><br/><span className="mu sm">{d}</span></li>)}</ol></div>
    <div className="box col"><div className="row sb"><span className="mu">Items</span><span>{n} item{n>1?'s':''} from {ns} store{ns>1?'s':''}</span></div>
      {o.items.map((i,x)=><div className="row sb sm mu" key={x}><span>{i.name} ({i.color}/{i.size}) x{i.qty}</span><span>{egp(i.price*i.qty)}</span></div>)}
      <div className="row sb"><span className="mu">Deliver to</span><span>{o.addr.area}, {o.addr.street}</span></div><div className="row sb"><span className="mu">Payment</span><span>{o.pay}, {o.paid.toLowerCase()}</span></div>
      <div className="row sb tot"><b>Total to pay</b><b>{egp(o.total)}</b></div></div>
    {k<3&&<button className="btn ghost full" onClick={()=>setStatus(o.id,STEPS[k+1][0])}>Demo: move to next status</button>}</main>;
}

export function Auth({mode}){
  const {login,register}=useApp();const nav=useNavigate(),loc=useLocation(),reg=mode==='register';
  const [f,setF]=useState({name:'',email:'',phone:'',password:'',confirm:'',role:'customer',terms:false,remember:true}),[show,setShow]=useState(false),[er,setEr]=useState({}),[busy,setBusy]=useState(false);
  const str=[/.{8,}/,/[A-Z]/,/\d/,/[^A-Za-z0-9]/].filter(r=>r.test(f.password)).length;
  const up=k=>e=>setF({...f,[k]:e.target.type==='checkbox'?e.target.checked:e.target.value});
  const submit=async e=>{e.preventDefault();const x={};
    if(!/^\S+@\S+\.\S+$/.test(f.email))x.email='Enter a valid email';if(f.password.length<6)x.password='Use at least 6 characters';
    if(reg){if(f.name.trim().length<2)x.name='Enter your full name';if(!/^01\d{9}$/.test(f.phone))x.phone='Enter an 11-digit mobile number';if(f.confirm!==f.password)x.confirm='Passwords do not match';if(!f.terms)x.terms='Accept the terms to continue'}
    setEr(x);if(Object.keys(x).length)return;setBusy(true);
    const r=reg?await register(f):await login(f.email,f.password,f.remember);setBusy(false);
    if(r.error){setEr({form:r.error});return}
    toast.success(reg?'Account created':'Welcome back');nav(loc.state?.from||(r.user.role==='seller'?'/seller':'/'),{replace:true});};
  return <main className="wrap sec narrow"><Logo h={24}/><h1 className="h1s">{reg?'Create your account':'Log in'}</h1>
    <form className="col" onSubmit={submit} noValidate>
      {reg&&<Field label="Full name" err={er.name}><input className="in" value={f.name} onChange={up('name')} autoComplete="name"/></Field>}
      <Field label="Email" err={er.email}><input className="in" type="email" value={f.email} onChange={up('email')} autoComplete="email"/></Field>
      {reg&&<Field label="Phone number" err={er.phone}><input className="in" inputMode="tel" value={f.phone} onChange={up('phone')} placeholder="01XXXXXXXXX"/></Field>}
      <Field label="Password" err={er.password}><div className="pw"><input className="in" type={show?'text':'password'} value={f.password} onChange={up('password')} autoComplete={reg?'new-password':'current-password'}/><button type="button" className="ic" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(!show)}>{show?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></Field>
      {reg&&<><div className="meter" aria-label={'Password strength '+str+' of 4'}>{[1,2,3,4].map(i=><i key={i} className={i<=str?'on':''}/>)}</div>
        <Field label="Confirm password" err={er.confirm}><input className="in" type={show?'text':'password'} value={f.confirm} onChange={up('confirm')} autoComplete="new-password"/></Field>
        <Field label="Account type"><select className="in" value={f.role} onChange={up('role')}><option value="customer">Customer</option><option value="seller">Seller (store owner)</option></select></Field>
        <label className="row g sm"><input type="checkbox" checked={f.terms} onChange={up('terms')}/>I accept the terms and conditions</label>{er.terms&&<small className="er">{er.terms}</small>}</>}
      {!reg&&<div className="row sb sm"><label className="row g"><input type="checkbox" checked={f.remember} onChange={up('remember')}/>Remember me</label><Link to="/forgot-password" className="u">Forgot password?</Link></div>}
      {er.form&&<p className="er" role="alert">{er.form}</p>}
      <button className="btn full" disabled={busy}>{reg?'Create account':'Log in'}</button>
      <p className="mu sm">{reg?<>Already have an account? <Link to="/login" className="u">Log in</Link></>:<>New here? <Link to="/register" className="u">Create an account</Link></>}</p>
      {!reg&&<p className="mu sm">Demo accounts: customer@oddfit.com / customer123 and seller@oddfit.com / seller123</p>}</form></main>;
}

export function Forgot(){
  const {hasEmail,resetPassword}=useApp();const [email,setEmail]=useState(''),[pw,setPw]=useState(''),[step,setStep]=useState(1),[er,setEr]=useState('');
  const next=async e=>{e.preventDefault();setEr('');
    if(step===1){if(!/^\S+@\S+\.\S+$/.test(email))return setEr('Enter a valid email');if(!hasEmail(email))return setEr('No account uses this email.');setStep(2)}
    else{if(pw.length<6)return setEr('Use at least 6 characters');await resetPassword(email,pw);setStep(3)}};
  return <main className="wrap sec narrow"><Logo h={24}/><h1 className="h1s">Reset password</h1>
    {step<3?<form className="col" onSubmit={next} noValidate><p className="mu sm">Demo only: no email is sent. Confirm your registered email, then choose a new password here.</p>
      {step===1?<Field label="Registered email" err={er}><input className="in" value={email} onChange={e=>setEmail(e.target.value)}/></Field>:<Field label="New password" err={er}><input className="in" type="password" value={pw} onChange={e=>setPw(e.target.value)}/></Field>}
      <button className="btn full">{step===1?'Continue':'Save new password'}</button></form>
      :<div className="col"><p>Your password was changed in this demo.</p><Link to="/login" className="btn full">Log in</Link></div>}</main>;
}

export function Profile(){
  const {me,updateProfile,orders,products,favs}=useApp();const [f,setF]=useState({name:me.name,email:me.email,phone:me.phone});
  const mine=orders.filter(o=>o.userId===me.id),fav=products.filter(p=>favs.includes(p.id));
  const save=e=>{e.preventDefault();if(!/^\S+@\S+\.\S+$/.test(f.email)||f.name.trim().length<2)return toast.error('Check your name and email.');const r=updateProfile(f);r?toast.error(r):toast.success('Profile saved')};
  return <main className="wrap sec"><h1 className="h1s">Hi, {me.name.split(' ')[0]}</h1>
    <form className="box col narrow0" onSubmit={save}><h2>Account</h2><Field label="Name"><input className="in" value={f.name} onChange={e=>setF({...f,name:e.target.value})}/></Field><Field label="Email"><input className="in" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/></Field><Field label="Phone"><input className="in" value={f.phone} onChange={e=>setF({...f,phone:e.target.value})}/></Field><button className="btn">Save changes</button></form>
    <h2 id="orders" className="sec2">My orders</h2>{mine.length?<div className="grid3">{mine.map(o=><Link key={o.id} to={'/order/'+o.id} className="box col"><b>Order #{o.id}</b><span className="mu sm">{new Date(o.date).toLocaleDateString()} · {o.status}</span><b>{egp(o.total)}</b></Link>)}</div>:<p className="mu">No orders yet. <Link to="/shop" className="u">Start shopping</Link></p>}
    <h2 className="sec2">Favorites</h2>{fav.length?<div className="grid4">{fav.map(p=><ProductCard key={p.id} p={p}/>)}</div>:<p className="mu">Tap the heart on any product to save it here.</p>}</main>;
}

const ST=['Pending','Confirmed','Out for delivery','Delivered'];
export function Seller(){
  const {me,products,orders,stores,saveProduct,deleteProduct,setStatus}=useApp();const [tab,setTab]=useState('Products'),[form,setForm]=useState(null);
  const store=stores.find(s=>s.id===me.storeId),mine=products.filter(p=>p.store===me.storeId),inc=orders.filter(o=>o.items.some(i=>i.store===me.storeId));
  const rev=inc.reduce((a,o)=>a+o.items.filter(i=>i.store===me.storeId).reduce((s,i)=>s+i.price*i.qty,0),0);
  const tog=(k,v)=>setForm({...form,[k]:form[k].includes(v)?form[k].filter(x=>x!==v):[...form[k],v]});
  const save=e=>{e.preventDefault();if(!form.name.trim()||!(+form.price>0)||!form.colors.length||!form.sizes.length)return toast.error('Add a name, a price, at least one color and one size.');
    saveProduct({...form,price:+form.price,stock:+form.stock,type:form.type||form.cat});toast.success('Product saved');setForm(null)};
  const blank={name:'',price:'',cat:'men',type:'',colors:[],sizes:[],stock:10};
  return <div className="dash"><aside className="side"><Logo h={22}/>{['Products','Orders'].map(t=><button key={t} className={tab===t?'on':''} onClick={()=>setTab(t)}>{t}</button>)}<Link to="/">Back to shop</Link></aside>
    <main className="dmain"><div className="row sb"><div><p className="mu sm">Store dashboard</p><h1 className="h1s">{store?.name}</h1></div><button className="btn" onClick={()=>{setTab('Products');setForm(blank)}}><Plus size={14}/> Add product</button></div>
      <div className="grid3"><div className="box"><span className="mu sm">Products</span><h2>{mine.length}</h2></div><div className="box"><span className="mu sm">Orders</span><h2>{inc.length}</h2></div><div className="box"><span className="mu sm">Revenue (demo data)</span><h2>{egp(rev)}</h2></div></div>
      {tab==='Products'&&<div className="box"><h2>Your products</h2><div className="tw"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Sizes and colors</th><th>Stock</th><th/></tr></thead><tbody>{mine.map(p=><tr key={p.id}><td><b>{p.name}</b></td><td>{p.cat}</td><td>{egp(p.price)}</td><td>{p.sizes.length} sizes, {p.colors.length} colors</td><td><span className="tag">{p.stock===0?'Out of stock':p.stock<6?'Low stock':'In stock'}</span></td>
        <td><button className="u" onClick={()=>setForm({...p})}>Edit</button> <button className="u" onClick={()=>{if(confirm('Delete '+p.name+'?')){deleteProduct(p.id);toast.success('Product deleted')}}}>Delete</button></td></tr>)}</tbody></table></div>{!mine.length&&<p className="mu">No products yet. Add your first one.</p>}</div>}
      {tab==='Orders'&&<div className="box"><h2>Incoming orders</h2>{inc.length?<div className="tw"><table><thead><tr><th>Order</th><th>Items</th><th>Area</th><th>Payment</th><th>Status</th></tr></thead><tbody>{inc.map(o=><tr key={o.id}><td><b>#{o.id}</b></td><td className="mu">{o.items.filter(i=>i.store===me.storeId).map(i=>i.name).join(', ')}</td><td>{o.addr.area}</td><td>{o.pay}, {o.paid}</td>
        <td><select value={o.status} onChange={e=>setStatus(o.id,e.target.value)} aria-label={'Status of order '+o.id}>{ST.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>:<p className="mu">No orders yet. Orders from customers appear here.</p>}</div>}
      {form&&<form className="box col" onSubmit={save}><h2>{form.id?'Edit product':'New product'}</h2><div className="two"><Field label="Product name"><input className="in" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></Field><Field label="Price (EGP)"><input className="in" type="number" min="1" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></Field>
        <Field label="Category"><select className="in" value={form.cat} onChange={e=>setForm({...form,cat:e.target.value,sizes:[]})}>{['women','men','kids','shoes','accessories'].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Stock"><input className="in" type="number" min="0" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})}/></Field></div>
        <b>Sizes</b><div className="row g wrapf">{sizesFor(form.cat).map(s=><button type="button" key={s} className={'chip'+(form.sizes.includes(s)?' on':'')} onClick={()=>tog('sizes',s)}>{s}</button>)}</div>
        <b>Colors</b><div className="row g wrapf">{Object.keys(SW).map(c=><button type="button" key={c} className={'chip'+(form.colors.includes(c)?' on':'')} onClick={()=>tog('colors',c)}>{c}</button>)}</div>
        <div className="row g"><button className="btn">Save product</button><button type="button" className="btn ghost" onClick={()=>setForm(null)}>Cancel</button></div></form>}</main></div>;
}
