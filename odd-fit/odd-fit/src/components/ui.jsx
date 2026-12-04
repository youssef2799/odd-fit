import {useEffect, useId, useState} from 'react';
import {Link} from 'react-router-dom';
import {AnimatePresence, motion} from 'framer-motion';
import {ChevronDown, ChevronRight, Minus, Plus, X} from 'lucide-react';
import {RevealText} from './motion.jsx';

/** ODD wordmark drawn with a CSS mask so it follows the text colour in both themes. */
export function Logo({h = 22, to = '/', label = 'odd fit home', suffix = true}) {
  return (
    <Link to={to} className="logo" aria-label={label}>
      <span className="logo-mark" style={{height: h, width: h * 2.41}} aria-hidden="true" />
      {suffix && <span className="logo-fit" style={{fontSize: h * 0.9}}>fit</span>}
    </Link>
  );
}

export function Field({label, err, hint, children, className = ''}) {
  return (
    <label className={'field ' + className + (err ? ' has-err' : '')}>
      <span className="field-label">{label}</span>
      {children}
      {err ? <small className="field-err" role="alert">{err}</small> : hint ? <small className="field-hint">{hint}</small> : null}
    </label>
  );
}

export function useEscape(active, fn) {
  useEffect(() => {
    if (!active) return;
    const h = e => e.key === 'Escape' && fn();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active, fn]);
}

export function useLockBody(active) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [active]);
}

export function Modal({open, onClose, title, children}) {
  useEscape(open, onClose);
  useLockBody(open);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay center" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} onClick={onClose}>
          <motion.div className="modal" role="dialog" aria-modal="true" aria-label={title}
            initial={{y: 16, opacity: 0}} animate={{y: 0, opacity: 1}} exit={{y: 16, opacity: 0}}
            onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{title}</h3>
              <button className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Slide-in panel used for the bag, mobile menu and mobile filters. */
export function Drawer({open, onClose, side = 'right', label, children, className = ''}) {
  useEscape(open, onClose);
  useLockBody(open);
  const from = side === 'right' ? '100%' : side === 'left' ? '-100%' : 0;
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} onClick={onClose}>
          <motion.aside className={`drawer drawer-${side} ${className}`} role="dialog" aria-modal="true" aria-label={label}
            initial={side === 'bottom' ? {y: '100%'} : {x: from}} animate={side === 'bottom' ? {y: 0} : {x: 0}}
            exit={side === 'bottom' ? {y: '100%'} : {x: from}} transition={{type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.32}}
            onClick={e => e.stopPropagation()}>
            {children}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Accordion({title, children, defaultOpen = false}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div className={'acc' + (open ? ' open' : '')}>
      <button className="acc-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span>{title}</span><ChevronDown size={18} />
      </button>
      <div className="acc-body" id={id} hidden={!open}>{children}</div>
    </div>
  );
}

export function Qty({value, onChange, min = 1, max = 99, size = "md"}) {
  return (
    <div className={'qty qty-' + size}>
      <button type="button" aria-label="Decrease quantity" disabled={value <= min}
        onClick={() => onChange(value - 1)}><Minus size={14} /></button>
      <span aria-live="polite">{value}</span>
      <button type="button" aria-label="Increase quantity" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={14} /></button>
    </div>
  );
}

export function Crumbs({items}) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map(([label, to], i) => (
        <span key={label + i}>
          {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
          {i < items.length - 1 && <ChevronRight size={12} aria-hidden="true" />}
        </span>
      ))}
    </nav>
  );
}

export function Empty({icon: Icon, title, text, action, level = 'h3'}) {
  const H = level;
  return (
    <div className="empty">
      {Icon && <span className="empty-icon"><Icon size={26} strokeWidth={1.5} /></span>}
      <H className="h3">{title}</H>
      {text && <p className="muted">{text}</p>}
      {action}
    </div>
  );
}

export function SectionHead({eyebrow, title, link, linkLabel = 'View all'}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <motion.p className="eyebrow" initial={{opacity: 0, y: 8}} whileInView={{opacity: 1, y: 0}} viewport={{once: true}} transition={{duration: 0.6}}>{eyebrow}</motion.p>}
        <RevealText as="h2" className="h2" text={title} inView stagger={0.05} />
      </div>
      {link && <Link to={link} className="link-arrow">{linkLabel} <ChevronRight size={16} /></Link>}
    </div>
  );
}

/** Small honest marker for features that still need a backend. */
export function Pending({children}) {
  return <p className="pending" role="note"><span className="pending-dot" aria-hidden="true" />{children}</p>;
}
