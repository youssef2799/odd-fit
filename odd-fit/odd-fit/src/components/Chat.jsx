import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {AnimatePresence, motion} from 'framer-motion';
import {ArrowUp, Mic, RotateCcw, Sparkles, X} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {askAI} from '../ai.js';
import {egp} from '../lib/format.js';
import {ProductImage} from './product.jsx';
import {useEscape} from './ui.jsx';

const PROMPTS = {
  'en-US': ['A black zip hoodie under 1000', 'White oversized t-shirt', 'Something to wear to a wedding'],
  'ar-EG': ['هودي أسود أوفرسايز أقل من 1000', 'تيشيرت أبيض', 'حاجة ألبسها في فرح'],
};
const BLOCKED = 'Microphone access is blocked. Allow it in your browser settings. / المايك مقفول، اسمح بيه من إعدادات المتصفح.';
const ERR = {
  'not-allowed': BLOCKED, 'service-not-allowed': BLOCKED,
  'no-speech': 'I did not hear anything. Tap the mic and try again. / ما سمعتش حاجة، جرب تاني.',
  'audio-capture': 'No microphone found. / مفيش مايك متوصل.',
  network: 'Voice needs an internet connection and may not work in every browser. Try Chrome or Safari.',
  aborted: 'The microphone was interrupted. Tap the mic and speak after “Listening”. / المايك اتقطع، جرب تاني.',
  'language-not-supported': 'This browser does not support that voice language. / المتصفح ده مش بيدعم اللغة دي.',
};
const HELLO = {who: 'ai', text: 'Hi! Describe what you are looking for — a type, a colour, an occasion or a budget.\nاوصف اللي عايزه، أو اضغط على المايك وقوله.'};

/** Shopping assistant (local keyword matcher in src/ai.js — no external AI service is called). */
export function Chat({open, onClose, seed}) {
  const {products, stores} = useApp();
  const [msgs, setMsgs] = useState([HELLO]);
  const [text, setText] = useState('');
  const [rec, setRec] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState(() => localStorage.getItem('voiceLang') || 'ar-EG');
  const recog = useRef(null), end = useRef(null), transcript = useRef('');
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  useEscape(open, onClose);

  const send = q => {
    q = q.trim();
    if (!q) return;
    setText('');
    setMsgs(m => [...m, {who: 'me', text: q}]);
    setBusy(true);
    setTimeout(() => {
      const r = askAI(q, products, stores);
      setMsgs(m => [...m, {who: 'ai', text: r.reply, items: r.items}]);
      setBusy(false);
    }, 500);
  };

  const swap = () => {
    recog.current?.stop();
    const n = lang === 'ar-EG' ? 'en-US' : 'ar-EG';
    setLang(n);
    localStorage.setItem('voiceLang', n);
  };

  const listen = () => {
    if (!SR) { toast.error('Voice search is not supported in this browser. Use Chrome, Edge or Safari.'); return; }
    if (rec) { recog.current?.stop(); return; }
    if (recog.current) { recog.current.onend = null; recog.current.onerror = null; try { recog.current.abort(); } catch { /* ignore */ } }
    transcript.current = '';
    setText('');
    const r = new SR();
    r.lang = lang; r.interimResults = true; r.continuous = false;
    r.onresult = e => { const t = [...e.results].map(x => x[0].transcript).join(''); transcript.current = t; setText(t); };
    r.onerror = e => { setRec(false); transcript.current = ''; r.onend = null; toast.error(ERR[e.error] || 'Voice error: ' + e.error); };
    r.onend = () => { setRec(false); const t = transcript.current.trim(); transcript.current = ''; if (t) send(t); else toast.error(ERR['no-speech']); };
    recog.current = r;
    try { r.start(); setRec(true); } catch { toast.error('Could not start the microphone. Try again.'); }
  };

  useEffect(() => {
    if (!open || !seed) return;
    if (seed.q) send(seed.q);
    else if (seed.voice) listen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);
  useEffect(() => { end.current?.scrollIntoView({behavior: 'smooth', block: 'end'}); }, [msgs, busy]);
  useEffect(() => { if (!open) recog.current?.stop(); }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="chat" role="dialog" aria-label="Shopping assistant"
          initial={{y: 24, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: 24, opacity: 0}} transition={{duration: 0.22}}>
          <div className="chat-head">
            <div className="chat-title"><span className="chat-ico"><Sparkles size={16} /></span><div><b>Style assistant</b><small className="muted">Finds pieces across every store</small></div></div>
            <div className="chat-tools">
              <button className="chip sm" aria-label="Voice language" onClick={swap}>{lang === 'ar-EG' ? 'عربي' : 'EN'}</button>
              <button className="icon-btn sm" aria-label="Clear conversation" onClick={() => setMsgs([HELLO])}><RotateCcw size={16} /></button>
              <button className="icon-btn sm" aria-label="Close assistant" onClick={onClose}><X size={18} /></button>
            </div>
          </div>
          <div className="chat-msgs">
            {msgs.map((m, i) => (
              <div key={i} className={'msg ' + m.who}>
                <div className="bubble" dir="auto">{m.text}</div>
                {m.items?.map(p => (
                  <Link key={p.id} to={'/product/' + p.id} className="chat-item" onClick={onClose}>
                    <ProductImage p={p} className="thumb" />
                    <span><b>{p.name}</b><small className="muted">{stores.find(s => s.id === p.store)?.name}</small><small>{egp(p.price)}</small></span>
                  </Link>
                ))}
                {m.items?.length > 0 && i === msgs.length - 1 && (
                  <div className="chips"><button className="chip sm" onClick={() => send('Show similar ' + m.items[0].type)}>Show similar</button></div>
                )}
              </div>
            ))}
            {busy && <div className="msg ai"><div className="bubble typing"><i /><i /><i /></div></div>}
            {msgs.length === 1 && <div className="chips">{PROMPTS[lang].map(p => <button className="chip sm" key={p} onClick={() => send(p)} dir="auto">{p}</button>)}</div>}
            <div ref={end} />
          </div>
          {rec && <p className="chat-listen" role="status"><span className="pulse" /> Listening… / بسمعك</p>}
          <form className="chat-bar" onSubmit={e => { e.preventDefault(); send(text); }}>
            <button type="button" className={'icon-btn' + (rec ? ' rec' : '')} aria-label={rec ? 'Stop recording' : 'Start voice search'} onClick={listen}><Mic size={18} /></button>
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Describe what you want…" aria-label="Describe what you want" dir="auto" />
            <button className="send" aria-label="Send" disabled={!text.trim()}><ArrowUp size={18} /></button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
