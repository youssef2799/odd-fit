import {useState} from 'react';
import {Link, Navigate, useLocation, useNavigate} from 'react-router-dom';
import {Eye, EyeOff, CheckCircle2, MailCheck} from 'lucide-react';
import toast from 'react-hot-toast';
import {useApp} from '../store.jsx';
import {isEmail, isPhone} from '../lib/format.js';
import {Field, Logo, Pending} from '../components/ui.jsx';
import {ProductImage} from '../components/product.jsx';

function AuthShell({title, sub, children}) {
  const {products} = useApp();
  const art = [products.find(p => p.id === 30), products.find(p => p.id === 2)].filter(Boolean);
  return (
    <main className="auth">
      <div className="auth-art" aria-hidden="true">
        <div className="auth-art-tiles">{art.map(p => <ProductImage key={p.id} p={p} />)}</div>
        <p className="auth-quote">THINK<br />FURTHER</p>
      </div>
      <div className="auth-form">
        <div className="auth-card">
          <Logo h={22} />
          <h1 className="h2">{title}</h1>
          {sub && <p className="muted">{sub}</p>}
          {children}
        </div>
      </div>
    </main>
  );
}

function Password({value, onChange, auto, show, setShow}) {
  return (
    <div className="pw">
      <input className="input" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={auto} />
      <button type="button" className="icon-btn sm" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  );
}

export function Auth({mode}) {
  const {me, login, register, backend} = useApp();
  const nav = useNavigate(), loc = useLocation();
  const reg = mode === 'register';
  const [f, setF] = useState({name: '', email: '', phone: '', password: '', confirm: '', role: 'customer', terms: false, remember: true});
  const [show, setShow] = useState(false), [er, setEr] = useState({}), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  if (sent) {
    return (
      <AuthShell title="Check your email" sub={`We sent a confirmation link to ${f.email}. Open it to activate your account, then log in.`}>
        <div className="form">
          <p className="success-line"><MailCheck size={20} /> Didn’t get it? Check your spam folder.</p>
          <Link to="/login" state={loc.state} className="btn btn-lg btn-block">Go to log in</Link>
        </div>
      </AuthShell>
    );
  }
  if (me && !busy) return <Navigate to={me.role === 'seller' ? '/seller' : '/account'} replace />;
  const strength = [/.{8,}/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(f.password)).length;
  const up = k => e => { setF({...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value}); if (er[k] || er.form) setEr({...er, [k]: undefined, form: undefined}); };

  const submit = async e => {
    e.preventDefault();
    const x = {};
    if (!isEmail(f.email)) x.email = 'Enter a valid email address';
    if (f.password.length < (reg && backend ? 8 : 6)) x.password = `Use at least ${reg && backend ? 8 : 6} characters`;
    if (reg) {
      if (f.name.trim().length < 2) x.name = 'Enter your full name';
      if (!isPhone(f.phone)) x.phone = 'Enter an 11-digit mobile number starting with 01';
      if (f.confirm !== f.password) x.confirm = 'Passwords do not match';
      if (!f.terms) x.terms = 'Please accept the terms to continue';
    }
    setEr(x);
    if (Object.keys(x).length) return;
    setBusy(true);
    const r = reg ? await register(f) : await login(f.email, f.password, f.remember);
    if (r.error) { setBusy(false); setEr({form: r.error}); return; }
    if (r.confirm) { setBusy(false); setSent(true); return; }
    toast.success(reg ? 'Welcome to odd fit!' : `Welcome back, ${r.user.name.split(' ')[0]}`);
    nav(loc.state?.from || (r.user.role === 'seller' ? '/seller' : '/account'), {replace: true});
  };

  return (
    <AuthShell title={reg ? 'Create your account' : 'Welcome back'} sub={reg ? 'Track orders, save favourites and check out faster.' : 'Log in to your odd fit account.'}>
      <form className="form" onSubmit={submit} noValidate>
        {reg && <Field label="Full name" err={er.name}><input className="input" value={f.name} onChange={up('name')} autoComplete="name" /></Field>}
        <Field label="Email" err={er.email}><input className="input" type="email" value={f.email} onChange={up('email')} autoComplete="email" /></Field>
        {reg && <Field label="Mobile number" err={er.phone}><input className="input" inputMode="tel" value={f.phone} onChange={up('phone')} placeholder="01XXXXXXXXX" autoComplete="tel" /></Field>}
        <Field label="Password" err={er.password}><Password value={f.password} onChange={up('password')} auto={reg ? 'new-password' : 'current-password'} show={show} setShow={setShow} /></Field>
        {reg && (
          <>
            <div className="meter" aria-label={`Password strength ${strength} of 4`}>{[1, 2, 3, 4].map(i => <i key={i} className={i <= strength ? 'on s' + strength : ''} />)}</div>
            <Field label="Confirm password" err={er.confirm}><input className="input" type={show ? 'text' : 'password'} value={f.confirm} onChange={up('confirm')} autoComplete="new-password" /></Field>
            {!backend && <Field label="Account type">
              <select className="input" value={f.role} onChange={up('role')}>
                <option value="customer">Customer</option>
                <option value="seller">Seller (store owner)</option>
              </select>
            </Field>}
            <label className="check"><input type="checkbox" checked={f.terms} onChange={up('terms')} /><span>I accept the terms and conditions</span></label>
            {er.terms && <small className="field-err">{er.terms}</small>}
          </>
        )}
        {!reg && (
          <div className="row-between small">
            <label className="check"><input type="checkbox" checked={f.remember} onChange={up('remember')} /><span>Remember me</span></label>
            <Link to="/forgot-password" className="link">Forgot password?</Link>
          </div>
        )}
        {er.form && <p className="form-err" role="alert">{er.form}</p>}
        <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Please wait…' : reg ? 'Create account' : 'Log in'}</button>
        <p className="muted small center">
          {reg ? <>Already have an account? <Link to="/login" state={loc.state} className="link">Log in</Link></>
            : <>New to odd fit? <Link to="/register" state={loc.state} className="link">Create an account</Link></>}
        </p>
        {!reg && !backend && <p className="demo-note">Demo accounts — customer@oddfit.com / customer123 · seller@oddfit.com / seller123</p>}
      </form>
    </AuthShell>
  );
}

export function Forgot() {
  const {backend} = useApp();
  return backend ? <ForgotEmail /> : <ForgotDemo />;
}

/** Backend: Supabase emails a reset link that opens /reset-password. */
function ForgotEmail() {
  const {sendReset} = useApp();
  const [email, setEmail] = useState(''), [er, setEr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (!isEmail(email)) return setEr('Enter a valid email address');
    setBusy(true); setEr('');
    try { await sendReset(email); setDone(true); } catch (x) { setEr(x.message); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Reset your password" sub={done ? null : 'Enter the email you registered with and we’ll send you a link.'}>
      {done ? (
        <div className="form">
          <p className="success-line"><MailCheck size={20} /> If an account uses {email}, a reset link is on its way.</p>
          <p className="muted small">The link opens a page where you choose a new password. Check your spam folder too.</p>
          <Link to="/login" className="btn btn-lg btn-block">Back to log in</Link>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          <Field label="Email" err={er}><input className="input" type="email" value={email} onChange={e => { setEmail(e.target.value); setEr(''); }} autoComplete="email" /></Field>
          <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
          <p className="muted small center"><Link to="/login" className="link">Back to log in</Link></p>
        </form>
      )}
    </AuthShell>
  );
}

/** Backend: page opened from the reset email. Supabase signs the visitor in for this purpose only. */
export function ResetPassword() {
  const {me, authReady, setNewPassword} = useApp();
  const [pw, setPw] = useState(''), [pw2, setPw2] = useState(''), [show, setShow] = useState(false);
  const [er, setEr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const submit = async e => {
    e.preventDefault();
    if (pw.length < 8) return setEr('Use at least 8 characters');
    if (pw !== pw2) return setEr('Passwords do not match');
    setBusy(true); setEr('');
    try { await setNewPassword(pw); setDone(true); } catch (x) { setEr(x.message); } finally { setBusy(false); }
  };
  if (!authReady) return <AuthShell title="Reset your password" sub="Checking your link…" />;
  if (!me && !done) {
    return (
      <AuthShell title="This link has expired" sub="Reset links work once and for a short time. Ask for a new one.">
        <div className="form"><Link to="/forgot-password" className="btn btn-lg btn-block">Send a new link</Link></div>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={done ? 'Password updated' : 'Choose a new password'} sub={done ? null : me?.email}>
      {done ? (
        <div className="form">
          <p className="success-line"><CheckCircle2 size={20} /> Your password was updated and you’re logged in.</p>
          <Link to="/account" className="btn btn-lg btn-block">Go to my account</Link>
        </div>
      ) : (
        <form className="form" onSubmit={submit} noValidate>
          <Field label="New password"><Password value={pw} onChange={e => { setPw(e.target.value); setEr(''); }} auto="new-password" show={show} setShow={setShow} /></Field>
          <Field label="Confirm new password" err={er}><input className="input" type={show ? 'text' : 'password'} value={pw2} onChange={e => { setPw2(e.target.value); setEr(''); }} autoComplete="new-password" /></Field>
          <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </AuthShell>
  );
}

/** Demo mode: resets the password on this device (no email service). */
function ForgotDemo() {
  const {hasEmail, resetPassword} = useApp();
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [step, setStep] = useState(1), [er, setEr] = useState('');
  const next = async e => {
    e.preventDefault();
    setEr('');
    if (step === 1) {
      if (!isEmail(email)) return setEr('Enter a valid email address');
      if (!hasEmail(email)) return setEr('No account uses this email.');
      setStep(2);
    } else {
      if (pw.length < 6) return setEr('Use at least 6 characters');
      await resetPassword(email, pw);
      setStep(3);
    }
  };
  return (
    <AuthShell title="Reset your password" sub={step === 1 ? 'Enter the email you registered with.' : step === 2 ? `Choose a new password for ${email}.` : null}>
      {step < 3 ? (
        <form className="form" onSubmit={next} noValidate>
          {step === 1
            ? <Field label="Email" err={er}><input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></Field>
            : <Field label="New password" err={er}><input className="input" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" /></Field>}
          <button className="btn btn-lg btn-block">{step === 1 ? 'Continue' : 'Save new password'}</button>
          <Pending>Password-reset emails need a mail service that is not connected yet, so this demo resets the password directly on this device.</Pending>
          <p className="muted small center"><Link to="/login" className="link">Back to log in</Link></p>
        </form>
      ) : (
        <div className="form">
          <p className="success-line"><CheckCircle2 size={20} /> Your password was updated.</p>
          <Link to="/login" className="btn btn-lg btn-block">Log in</Link>
        </div>
      )}
    </AuthShell>
  );
}
