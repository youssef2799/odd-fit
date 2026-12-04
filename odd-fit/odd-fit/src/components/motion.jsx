import {Fragment, useEffect, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform} from 'framer-motion';

export const EASE = [0.22, 1, 0.36, 1];
const canHover = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Headline that rises in word by word from behind a mask. */
export function RevealText({text, as: Tag = 'span', className = '', delay = 0, stagger = 0.06, inView = false}) {
  const reduce = useReducedMotion();
  const lines = Array.isArray(text) ? text : [text];
  let i = 0;
  const trigger = inView ? {whileInView: 'show', viewport: {once: true, margin: '-40px'}} : {animate: 'show'};
  return (
    <Tag className={'reveal-text ' + className} aria-label={lines.map(l => (typeof l === 'string' ? l : l.text)).join(' ')}>
      <motion.span initial={reduce ? false : 'hide'} {...trigger} aria-hidden="true" style={{display: 'block'}}>
        {lines.map((line, li) => {
          const {text: t, className: lc = ''} = typeof line === 'string' ? {text: line} : line;
          return (
            <span key={li} className={'rt-line ' + lc}>
              {t.split(' ').map((w, wi) => {
                const d = delay + i++ * stagger;
                return (
                  <Fragment key={wi}>
                    <span className="rt-mask">
                      <motion.span className="rt-word" variants={{hide: {y: '110%', rotate: 4}, show: {y: '0%', rotate: 0, transition: {duration: 0.9, ease: EASE, delay: d}}}}>{w}</motion.span>
                    </span>
                    {wi < t.split(' ').length - 1 && ' '}
                  </Fragment>
                );
              })}
            </span>
          );
        })}
      </motion.span>
    </Tag>
  );
}

/** Fade-up on scroll. */
export function Reveal({children, delay = 0, y = 28, className = '', as = 'div'}) {
  const reduce = useReducedMotion();
  const M = motion[as];
  return (
    <M className={className} initial={reduce ? false : {opacity: 0, y}} whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, margin: '-60px'}} transition={{duration: 0.8, ease: EASE, delay}}>
      {children}
    </M>
  );
}

/** Children appear one after another when the group scrolls into view. */
export function Stagger({children, className = '', gap = 0.07}) {
  const reduce = useReducedMotion();
  return (
    <motion.div className={className} initial={reduce ? false : 'hide'} whileInView="show" viewport={{once: true, margin: '-60px'}}
      variants={{show: {transition: {staggerChildren: gap}}}}>
      {children}
    </motion.div>
  );
}
export const staggerItem = {hide: {opacity: 0, y: 30}, show: {opacity: 1, y: 0, transition: {duration: 0.8, ease: EASE}}};

/** Endless ticker band. */
export function Marquee({items, speed = 38, reverse = false, className = ''}) {
  const row = [...items, ...items];
  return (
    <div className={'marquee ' + className} aria-hidden="true">
      <div className="marquee-track" style={{animationDuration: speed + 's', animationDirection: reverse ? 'reverse' : 'normal'}}>
        {[0, 1].map(k => (
          <div className="marquee-group" key={k}>
            {row.map((t, i) => <span key={i} className="marquee-item">{t}<i className="marquee-star">✦</i></span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Pulls its child slightly towards the pointer (desktop only). */
export function Magnetic({children, strength = 0.28, className = ''}) {
  const ref = useRef(null);
  const x = useSpring(0, {stiffness: 220, damping: 16, mass: 0.4});
  const y = useSpring(0, {stiffness: 220, damping: 16, mass: 0.4});
  const move = e => {
    if (!canHover()) return;
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength);
    y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  return (
    <motion.span ref={ref} className={'magnetic ' + className} style={{x, y}} onPointerMove={move} onPointerLeave={() => { x.set(0); y.set(0); }}>
      {children}
    </motion.span>
  );
}

/** 3D tilt that follows the pointer (desktop only). */
export function Tilt({children, max = 7, className = ''}) {
  const ref = useRef(null);
  const rx = useSpring(0, {stiffness: 180, damping: 18});
  const ry = useSpring(0, {stiffness: 180, damping: 18});
  const gx = useMotionValue(50), gy = useMotionValue(50);
  const glare = useTransform([gx, gy], ([a, b]) => `radial-gradient(circle at ${a}% ${b}%, rgba(255,255,255,.28), transparent 55%)`);
  const move = e => {
    if (!canHover()) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * max * 2); rx.set((0.5 - py) * max * 2);
    gx.set(px * 100); gy.set(py * 100);
  };
  return (
    <motion.div ref={ref} className={'tilt ' + className} style={{rotateX: rx, rotateY: ry}} onPointerMove={move}
      onPointerLeave={() => { rx.set(0); ry.set(0); }}>
      {children}
      <motion.span className="tilt-glare" style={{background: glare}} aria-hidden="true" />
    </motion.div>
  );
}

/** Number that counts up when visible. */
export function Counter({to, suffix = '', duration = 1.6}) {
  const ref = useRef(null);
  const seen = useInView(ref, {once: true});
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const c = animate(0, to, {duration, ease: EASE, onUpdate: n => setV(Math.round(n))});
    return () => c.stop();
  }, [seen, to, duration]);
  return <span ref={ref}>{v}{suffix}</span>;
}

/** Thin bar at the top that tracks reading progress. */
export function ScrollProgress() {
  const {scrollYProgress} = useScroll();
  const scaleX = useSpring(scrollYProgress, {stiffness: 120, damping: 24, restDelta: 0.001});
  return <motion.div className="scroll-progress" style={{scaleX}} aria-hidden="true" />;
}

/** Soft cursor ring that grows over interactive elements (fine pointers only). */
/** Brand intro shown once per browser session. */
export function Intro() {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(() => {
    try { return !reduce && !sessionStorage.getItem('oddfit-intro'); } catch { return false; }
  });
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('oddfit-intro', '1'); } catch { /* ignore */ }
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => setShow(false), 1700);
    return () => { clearTimeout(t); document.body.style.overflow = ''; };
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="intro" exit={{clipPath: 'inset(0 0 100% 0)'}} transition={{duration: 0.9, ease: [0.76, 0, 0.24, 1]}}>
          <motion.span className="intro-mark" initial={{opacity: 0, scale: 0.85, filter: 'blur(8px)'}} animate={{opacity: 1, scale: 1, filter: 'blur(0px)'}} transition={{duration: 0.8, ease: EASE}} />
          <div className="intro-line"><motion.span initial={{scaleX: 0}} animate={{scaleX: 1}} transition={{duration: 1.2, ease: EASE, delay: 0.2}} /></div>
          <motion.p initial={{opacity: 0, letterSpacing: '0.6em'}} animate={{opacity: 1, letterSpacing: '0.32em'}} transition={{duration: 1, ease: EASE, delay: 0.35}}>THINK FURTHER</motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Page wrapper: content rises in, with a quick ink sweep between routes. */
export function PageTransition({children}) {
  const loc = useLocation();
  const reduce = useReducedMotion();
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  return (
    <>
      <motion.div key={loc.pathname} id="main"
        initial={reduce ? {opacity: 0} : {opacity: 0, y: 22}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.65, ease: EASE, delay: first.current ? 0 : 0.1}}>
        {children}
      </motion.div>
      {!reduce && <motion.div key={'sweep' + loc.pathname} className="route-sweep" initial={{scaleX: 0, transformOrigin: '0% 50%'}}
        animate={{scaleX: [0, 1, 1], opacity: [1, 1, 0]}} transition={{duration: 0.7, ease: EASE, times: [0, 0.6, 1]}} aria-hidden="true" />}
    </>
  );
}
