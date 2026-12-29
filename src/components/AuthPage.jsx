import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, MessageCircle, Sparkles } from 'lucide-react'
import { api } from '../services/api.js'
import { useAuth } from '../hooks/useAuth.js'
import './AuthPage.css'

export default function AuthPage() {
  const location = useLocation(); const navigate = useNavigate(); const { login } = useAuth()
  const mode = location.pathname === '/verify-email' ? 'verify' : location.pathname === '/reset-password' ? 'reset' : location.pathname === '/forgot-password' ? 'forgot' : location.pathname === '/register' ? 'register' : 'login'
  const token = new URLSearchParams(location.search).get('token')
  const [form, setForm] = useState({ email: '', username: '', displayName: '', password: '', confirm: '' })
  const [showPassword, setShowPassword] = useState(false); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState('')
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('')
    try {
      if (mode === 'login') { await login({ email: form.email, password: form.password }); navigate('/') }
      if (mode === 'register') { await api('/auth/register', { method: 'POST', body: { email: form.email, username: form.username, displayName: form.displayName, password: form.password }, authenticated: false }); setNotice('Your account is ready. Open the verification link sent to your email, then sign in.') }
      if (mode === 'forgot') { const result = await api('/auth/forgot-password', { method: 'POST', body: { email: form.email }, authenticated: false }); setNotice(result.message) }
      if (mode === 'reset') { if (form.password !== form.confirm) throw new Error('Passwords do not match.'); const result = await api('/auth/reset-password', { method: 'POST', body: { token, password: form.password }, authenticated: false }); setNotice(result.message) }
      if (mode === 'verify') { const result = await api(token ? '/auth/verify-email' : '/auth/resend-verification', { method: 'POST', body: token ? { token } : { email: form.email }, authenticated: false }); setNotice(result.message) }
    } catch (requestError) { setError(requestError.message) } finally { setBusy(false) }
  }
  const titles = { login: ['Welcome back', 'Pick up right where your conversations left off.'], register: ['Make room for good conversations', 'Create an account and bring your people together.'], forgot: ['Reset your password', 'We’ll send a secure reset link if the account exists.'], reset: ['Choose a new password', 'Use at least 10 characters for your new password.'], verify: ['Verify your email', 'One quick check and you’ll be ready to sign in.'] }

  return <main className="auth-page"><section className="auth-card"><div className="auth-brand"><span><MessageCircle size={18} fill="currentColor" /></span> SocialSync</div><div className="auth-art"><div className="auth-orbit orbit-one" /><div className="auth-orbit orbit-two" /><span className="auth-spark"><Sparkles size={19} /></span><div className="auth-chat-dot dot-a">M</div><div className="auth-chat-dot dot-b">J</div><div className="auth-chat-dot dot-c">S</div><div className="auth-art-center"><MessageCircle size={36} /></div></div><div className="auth-heading"><p className="eyebrow">A LITTLE CLOSER, EVERY DAY</p><h1>{titles[mode][0]}</h1><p>{titles[mode][1]}</p></div>
    {mode === 'verify' && !token ? <div className="auth-alert error">Enter your account email and we’ll send a fresh verification link if it needs one.</div> : null}
    {notice && <div className="auth-alert success">{notice}</div>}{error && <div className="auth-alert error" role="alert">{error}</div>}
    {!(mode === 'reset' && !token) && <form className="auth-form" onSubmit={submit}>
      {mode === 'register' && <><label>Display name<input name="displayName" value={form.displayName} onChange={change} required minLength="1" maxLength="60" autoComplete="name" placeholder="How people know you" /></label><label>Username<input name="username" value={form.username} onChange={change} required minLength="3" maxLength="30" pattern="[A-Za-z0-9_]+" autoComplete="username" placeholder="your_handle" /></label></>}
      {['login', 'register', 'forgot'].includes(mode) && <label>Email address<input name="email" value={form.email} onChange={change} type="email" autoComplete="email" required placeholder="you@example.com" /></label>}
      {['login', 'register', 'reset'].includes(mode) && <label>Password<div className="password-field"><input name="password" value={form.password} onChange={change} type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'login' ? 1 : 10} maxLength="128" placeholder={mode === 'login' ? 'Your password' : 'At least 10 characters'} /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>}
      {mode === 'reset' && <label>Confirm new password<input name="confirm" value={form.confirm} onChange={change} type={showPassword ? 'text' : 'password'} required minLength="10" maxLength="128" autoComplete="new-password" /></label>}
      {mode === 'verify' && !token && <label>Email address<input name="email" value={form.email} onChange={change} type="email" autoComplete="email" required placeholder="you@example.com" /></label>}
      {mode === 'login' && <div className="auth-form-meta"><span>Secure sign in with email verification</span><Link to="/forgot-password">Forgot password?</Link></div>}
      {mode === 'verify' ? <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : token ? 'Verify email' : 'Send verification link'}<ArrowRight size={17} /></button> : <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'register' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Save new password'}<ArrowRight size={17} /></button>}
    </form>}
    <div className="auth-switch">{mode === 'login' ? <>New to SocialSync? <Link to="/register">Create an account</Link></> : mode === 'register' ? <>Already have an account? <Link to="/auth">Sign in</Link></> : <Link to="/auth">Back to sign in</Link>}</div><p className="auth-privacy">By continuing, you agree to keep your conversations kind and respectful.</p>
  </section><aside className="auth-side"><div className="auth-side-copy"><p>YOUR PEOPLE,<br />ALL IN ONE PLACE.</p><span>Messages feel better when everyone’s in sync.</span></div><div className="auth-side-decoration"><i /><i /><i /><i /><b>the little things<br />are the big things</b></div><small>SocialSync · Stay in the loop, stay close.</small></aside></main>
}
