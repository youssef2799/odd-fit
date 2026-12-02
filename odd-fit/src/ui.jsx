import {useState,useRef,useEffect} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AnimatePresence,motion} from 'framer-motion';
import {ShoppingBag,Mic,X,ArrowRight,Shirt,Heart,Minus,Plus,Sparkles,Trash2} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from './store.jsx';
import {askAI} from './ai.js';

export const egp=n=>'EGP '+n.toLocaleString('en-US');
export const SW={Black:'#1a1a1a',Cream:'#F3F0E8',Stone:'#8d8a7d',Grey:'#6b6b70',Navy:'#1d2a44',Olive:'#5b5f3a',Blue:'#3b5b8c',Brown:'#6b4a32'};
export const Logo=({h=26})=><Link to="/" className="logo" aria-label="odd fit home"><img src="/logo-mark.png" alt="odd" style={{height:h}}/><span style={{fontSize:h*.95}}>fit</span></Link>;
export const Ph=({size=56,cls=''})=><div className={'ph '+cls}><Shirt size={size} strokeWidth={1}/></div>;

const TEE='M30 18 L12 32 L20 48 L28 42 L28 102 L72 102 L72 42 L80 48 L88 32 L70 18 Q50 30 30 18Z',HOOD='M28 24 L8 42 L14 82 L26 78 L28 52 L28 104 L72 104 L72 52 L74 78 L86 82 L92 42 L72 24 Q50 36 28 24Z',PANTS='M32 14 L68 14 L72 108 L54 108 L50 42 L46 108 L28 108Z';
export function Garment({type,tags=[],color}){
  const dark=['Black','Navy','Brown','Olive','Grey','Blue'].includes(color),ln=dark?'rgba(255,255,255,.3)':'rgba(0,0,0,.3)';
  const S={fill:SW[color]||'#777',stroke:ln,strokeWidth:1.2,strokeLinejoin:'round'},L={fill:'none',stroke:ln,strokeWidth:1,strokeLinecap:'round'};
  const collar=<path {...L} d="M37 19 L50 34 L63 19"/>;
  const m={tee:[TEE,<path {...L} d="M37 19 Q50 31 63 19"/>],polo:[TEE,<g>{collar}<path {...L} d="M50 34 L50 52"/></g>],shirt:[TEE,<g>{collar}<path {...L} d="M50 34 L50 102"/></g>],
    hoodie:[HOOD,<g><path {...L} d="M36 24 Q50 8 64 24"/><path {...L} d={tags.includes('zip')?'M50 34 L50 104':'M40 80 L60 80 L62 98 L38 98Z'}/></g>],jacket:[HOOD,<g><path {...L} d="M40 24 L50 42 L60 24"/><path {...L} d="M50 42 L50 104"/></g>],
    pants:[PANTS,<path {...L} d="M32 24 L68 24"/>],jeans:[PANTS,<path {...L} d="M32 24 L68 24 M46 24 L46 38"/>],
    dress:['M38 14 L62 14 L66 36 L78 108 L22 108 L34 36Z',<path {...L} d="M40 32 L60 32"/>],abaya:['M34 14 L66 14 L86 70 L80 74 L70 50 L74 112 L26 112 L30 50 L20 74 L14 70Z',<path {...L} d="M50 20 L50 112"/>],
    shoes:['M10 70 Q10 50 30 52 L44 62 Q60 58 80 66 Q94 70 92 82 L10 82Z',<path {...L} d="M10 76 L92 76"/>],bag:['M26 40 L74 40 L80 108 L20 108Z',<path {...L} d="M38 40 Q38 18 50 18 Q62 18 62 40"/>],
    belt:['M8 56 L92 56 L92 66 L8 66Z',<rect {...L} x="44" y="52" width="12" height="18" rx="2"/>],cap:['M20 70 Q20 36 52 36 Q80 36 80 70Z M58 70 Q92 70 94 78 L54 78Z',<path {...L} d="M52 36 L52 70"/>]};
  const [d,extra]=m[type]||m.tee;
  return <svg viewBox="0 0 100 120" style={{width:'62%',height:'auto'}} aria-hidden="true"><path {...S} d={d}/>{extra}</svg>;
}
export const Pic=({p,color,cls=''})=><div className={'ph '+cls}>{p.img?<img src={p.img} alt={p.name} loading="lazy"/>:<Garment type={p.type} tags={p.tags} color={color||p.colors[0]}/>}</div>;
export const Modal=({children,onClose})=><motion.div className="ov" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}><motion.div className="modal" role="dialog" initial={{y:20,opacity:0}} animate={{y:0,opacity:1}} exit={{y:20,opacity:0}} onClick={e=>e.stopPropagation()}>{children}</motion.div></motion.div>;
export const Field=({label,err,children})=><label className="fld"><span>{label}</span>{children}{err&&<small className="er">{err}</small>}</label>;

export function ProductCard({p}){
  const {favs,toggleFav,stores}=useApp();
  return <div className="pc"><button className="fav" aria-label={favs.includes(p.id)?'Remove from favorites':'Add to favorites'} onClick={()=>toggleFav(p.id)}><Heart size={16} fill={favs.includes(p.id)?'currentColor':'none'}/></button>
    <Link to={'/product/'+p.id}><Pic p={p}/><b>{p.name}</b><span className="mu">{stores.find(s=>s.id===p.store)?.name}</span><b className="pr">{p.stock?egp(p.price):'Out of stock'}</b></Link></div>;
}

export function Nav({openCart}){
  const {me,cart,logout}=useApp();const [menu,setMenu]=useState(false),[ask,setAsk]=useState(false);const nav=useNavigate();
  const n=cart.reduce((a,i)=>a+i.qty,0);
  return <header className="nav"><div className="wrap row sb"><Logo/>
    <nav className="links" aria-label="Main"><Link to="/stores">Stores</Link><Link to="/shop?cat=women">Women</Link><Link to="/shop?cat=men">Men</Link><Link to="/shop?cat=kids">Kids</Link></nav>
    <div className="row g">{me?<div className="menu"><button className="pill" onClick={()=>setMenu(!menu)}>{me.name.split(' ')[0]}</button>
      {menu&&<div className="drop" onClick={()=>setMenu(false)}>{me.role==='seller'?<Link to="/seller">Dashboard</Link>:<><Link to="/profile">Profile</Link><Link to="/profile#orders">My orders</Link></>}<button onClick={()=>setAsk(true)}>Log out</button></div>}</div>
      :<Link to="/login" className="lnk">Log in</Link>}
      <button className="ic" aria-label="Open bag" onClick={openCart}><ShoppingBag size={18}/>{n>0&&<i>{n}</i>}</button></div></div>
    <AnimatePresence>{ask&&<Modal onClose={()=>setAsk(false)}><h3>Log out?</h3><p className="mu">Your bag and favorites stay saved for next time.</p>
      <div className="row g"><button className="btn" onClick={()=>{logout();setAsk(false);nav('/')}}>Log out</button><button className="btn ghost" onClick={()=>setAsk(false)}>Cancel</button></div></Modal>}</AnimatePresence></header>;
}

export function Footer(){return <footer className="foot"><div className="wrap row sb"><Logo h={20}/><span className="mu sm">Visa, Apple Pay and Cash on Delivery. Delivery inside one governorate.</span><Link to="/profile#orders" className="u sm">Track an order</Link></div></footer>}

export function CartDrawer({open,onClose}){
  const {lines,groups,subtotal,setQty}=useApp();const nav=useNavigate();
  return <AnimatePresence>{open&&<motion.div className="ov r" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
    <motion.aside className="drawer" aria-label="Bag" initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{type:'tween',duration:.25}} onClick={e=>e.stopPropagation()}>
      <div className="row sb"><h3>Your bag</h3><button className="ic" aria-label="Close bag" onClick={onClose}><X size={18}/></button></div>
      <div className="grow">{!lines.length?<p className="mu">Your bag is empty. Browse the stores and add something you like.</p>
        :groups.map(g=><div className="box" key={g.store.id}><small className="mu">{g.store.name}</small>
          {g.items.map(l=><div className="line" key={l.i}><Pic p={l.p} color={l.color} cls="sm"/><div className="grow"><b>{l.p.name}</b><small className="mu">{l.color} / {l.size}</small>
            <div className="qty"><button aria-label={l.qty===1?'Remove':'Decrease'} onClick={()=>setQty(l.i,l.qty-1)}>{l.qty===1?<Trash2 size={12}/>:<Minus size={12}/>}</button>{l.qty}<button aria-label="Increase" disabled={l.qty>=l.p.stock} onClick={()=>setQty(l.i,l.qty+1)}><Plus size={12}/></button></div></div><b>{egp(l.p.price*l.qty)}</b></div>)}</div>)}</div>
      {lines.length>0&&<div><div className="row sb"><span>Subtotal</span><b>{egp(subtotal)}</b></div><button className="btn full" onClick={()=>{onClose();nav('/checkout')}}>Checkout</button></div>}
    </motion.aside></motion.div>}</AnimatePresence>;
}

const PROMPTS={'en-US':['A black zip hoodie under 1000','White oversized t-shirt','Something to wear to a wedding'],'ar-EG':['هودي أسود أوفرسايز أقل من 1000','تيشيرت أبيض','حاجة ألبسها في فرح']};
export function Chat({open,onClose,seed}){
  const {products,stores}=useApp();
  const hi={who:'ai',text:'What are you looking for? Describe it, or tap the mic and say it.\nاوصف اللي عايزه، أو اضغط على المايك وقوله.'};
  const [msgs,setMsgs]=useState([hi]),[text,setText]=useState(''),[rec,setRec]=useState(false),[busy,setBusy]=useState(false);
  const recog=useRef(null),end=useRef(null);
  const [lang,setLang]=useState(()=>localStorage.getItem('voiceLang')||'ar-EG');
  const swap=()=>{recog.current?.stop();const n=lang==='ar-EG'?'en-US':'ar-EG';setLang(n);localStorage.setItem('voiceLang',n)};
  const SR=typeof window!=='undefined'&&(window.SpeechRecognition||window.webkitSpeechRecognition);
  const send=q=>{q=q.trim();if(!q)return;setText('');setMsgs(m=>[...m,{who:'me',text:q}]);setBusy(true);
    setTimeout(()=>{const r=askAI(q,products,stores);setMsgs(m=>[...m,{who:'ai',text:r.reply,items:r.items}]);setBusy(false)},700)};
  const tr=useRef('');const [dbg,setDbg]=useState('');
  const ERR={'not-allowed':'Microphone access is blocked. Allow it in your browser settings. / المايك مقفول، اسمح بيه من إعدادات المتصفح.','service-not-allowed':'Microphone access is blocked. Allow it in your browser settings. / المايك مقفول، اسمح بيه من إعدادات المتصفح.','no-speech':'I did not hear anything. Tap the mic and try again. / ما سمعتش حاجة، جرب تاني.','audio-capture':'No microphone found. / مفيش مايك متوصل.','network':'Voice needs an internet connection and does not work in Brave. Try Chrome or Safari. / الصوت محتاج إنترنت ومش بيشتغل في Brave، جرب Chrome أو Safari.','aborted':'The microphone was interrupted. Tap the mic once, wait for "Listening", then speak. / المايك اتقطع، اضغط عليه مرة واحدة واستنى "بسمعك" وبعدين اتكلم.','language-not-supported':'This browser does not support that voice language. / المتصفح ده مش بيدعم اللغة دي.'};
  const listen=()=>{
    if(!SR){toast.error('Voice search is not supported in this browser. Use Chrome, Edge or Safari. / البحث الصوتي غير مدعوم، استخدم Chrome أو Safari.');return}
    if(rec){recog.current?.stop();return}
    if(recog.current){recog.current.onend=null;recog.current.onerror=null;try{recog.current.abort()}catch{}}
    tr.current='';setText('');setDbg('Starting... / بيبدأ');
    const r=new SR();r.lang=lang;r.interimResults=true;r.continuous=false;
    r.onstart=()=>setDbg('1) Started, waiting for the microphone / بدأ');r.onaudiostart=()=>setDbg('2) Microphone is on, speak now / المايك شغال، اتكلم');r.onspeechstart=()=>setDbg('3) Heard your voice / سمعت صوتك');
    r.onresult=e=>{const t=[...e.results].map(x=>x[0].transcript).join('');tr.current=t;setText(t);setDbg('4) '+t)};
    r.onerror=e=>{setDbg('Error: '+e.error);setRec(false);tr.current='';r.onend=null;toast.error(ERR[e.error]||'Voice error: '+e.error)};
    r.onend=()=>{setDbg(d=>d+' (ended)');setRec(false);const t=tr.current.trim();tr.current='';if(t)send(t);else toast.error(ERR['no-speech'])};
    recog.current=r;
    try{r.start();setRec(true)}catch(e){toast.error('Could not start the microphone. Try again.')}
  };
  useEffect(()=>{if(!open||!seed)return;if(seed.q)send(seed.q)},[seed]);
  useEffect(()=>{end.current?.scrollIntoView({behavior:'smooth'})},[msgs,busy]);
  useEffect(()=>{if(!open)recog.current?.stop()},[open]);
  return <AnimatePresence>{open&&<motion.div className="sheet" initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}} transition={{type:'tween',duration:.28}} role="dialog" aria-label="Shopping assistant">
    <div className="row sb sh"><div><Logo h={20}/><small className="mu">Shopping assistant</small></div>
      <div className="row g"><button className="pill sm" aria-label="Voice language" onClick={swap}>{lang==='ar-EG'?'عربي':'English'}</button><button className="lnk sm" onClick={()=>setMsgs([hi])}>Clear</button><button className="ic" aria-label="Close assistant" onClick={onClose}><X size={18}/></button></div></div>
    <div className="msgs">{msgs.map((m,i)=><motion.div key={i} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} className={'msg '+m.who}>
      <div className="bub" dir="auto">{m.text}</div>
      {m.items?.map(p=><div className="rc" key={p.id}><Pic p={p} cls="sm"/><div><b>{p.name}</b><small className="mu">{stores.find(s=>s.id===p.store)?.name}</small><b>{egp(p.price)}</b><Link to={'/product/'+p.id} className="u" onClick={onClose}>View product</Link></div></div>)}
      {m.items?.length>0&&i===msgs.length-1&&<div className="chips"><button onClick={()=>send('Show similar '+m.items[0].type)}>Show similar</button></div>}</motion.div>)}
      {busy&&<div className="msg ai"><div className="bub dots"><i/><i/><i/></div></div>}
      {msgs.length===1&&<div className="chips">{PROMPTS[lang].map(p=><button key={p} onClick={()=>send(p)}>{p}</button>)}</div>}<div ref={end}/></div>
    {(rec||dbg)&&<p className="listen" role="status">{rec&&<span className="pulse"/>}{dbg}</p>}
    <form className="bar" onSubmit={e=>{e.preventDefault();send(text)}}>
      <button type="button" className={'ic'+(rec?' on':'')} aria-label={rec?'Stop recording':'Start voice search'} onClick={listen}><Mic size={18}/></button>
      <input value={text} onChange={e=>setText(e.target.value)} placeholder="Describe what you want / اوصف اللي عايزه" aria-label="Describe what you want" dir="auto"/>
      <button className="send" aria-label="Send"><ArrowRight size={18}/></button></form>
  </motion.div>}</AnimatePresence>;
}
