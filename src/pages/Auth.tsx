import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useApp, useRoute, go } from '../state'
import { IMG } from '../data'
import { Img, Logo } from '../components/ui'

const normalizePhone = (p: string) => {
  const digits = p.replace(/\D/g, '')
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  return digits.length >= 10 ? `+${digits}` : ''
}

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const set = (i: number, ch: string) => {
    const d = ch.replace(/\D/g, '')
    if (d.length > 1) { onChange(d.slice(0, 6)); refs.current[Math.min(d.length, 5)]?.focus(); return }
    const arr = value.padEnd(6, ' ').split('')
    arr[i] = d || ' '
    onChange(arr.join('').trimEnd())
    if (d && i < 5) refs.current[i + 1]?.focus()
  }
  return (
    <div className="otp">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el }}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          maxLength={6}
          value={value[i]?.trim() ?? ''}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !value[i]?.trim() && i > 0) refs.current[i - 1]?.focus() }}
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  )
}

export function Login() {
  const app = useApp()
  const { query } = useRoute()
  const next = query.get('next') || '/stores'
  const [mode, setMode] = useState<'signin' | 'register'>(query.get('mode') === 'register' ? 'register' : 'signin')
  const [step, setStep] = useState<'details' | 'otp'>('details')
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (!cooldown) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const phone = normalizePhone(form.phone)

  const send = (e?: FormEvent) => {
    e?.preventDefault()
    setError('')
    if (!phone) return setError('Enter a valid phone number (10 digits).')
    const existing = app.findCustomer(phone)
    if (mode === 'register') {
      if (form.name.trim().length < 2) return setError('Please enter your full name.')
      if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Please enter a valid email address.')
      if (existing) return setError('This phone number is already registered. Please sign in instead.')
    } else if (!existing) {
      return setError('No account found for this number. Please register first.')
    }
    app.requestOtp(phone)
    setOtp('')
    setStep('otp')
    setCooldown(30)
  }

  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) return setError('Enter the 6-digit code.')
    if (!app.verifyOtp(phone, otp)) return setError('Incorrect code. Please check the SMS and try again.')
    app.signInCustomer({ phone, name: form.name.trim(), email: form.email.trim() })
    go(next)
  }

  return (
    <section className="auth">
      <div className="auth-media">
        <Img src={IMG.rawBeef} alt="" />
        <div className="auth-media-copy">
          <span className="eyebrow">Iqbal Foods</span>
          <h2 className="display-lg">Fresh halal,<br />ready for pickup.</h2>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-box">
          <Logo small />
          {step === 'details' ? (
            <>
              <div className="tabs">
                <button className={mode === 'signin' ? 'active' : ''} onClick={() => { setMode('signin'); setError('') }}>Sign in</button>
                <button className={mode === 'register' ? 'active' : ''} onClick={() => { setMode('register'); setError('') }}>Register</button>
              </div>
              <h1 className="display">{mode === 'signin' ? 'Welcome back' : 'Create account'}</h1>
              <p className="muted">{mode === 'signin' ? 'Enter your phone number and we will text you a one-time code.' : 'Register with your details. We will verify your phone with a one-time SMS code.'}</p>
              <form onSubmit={send} className="form">
                {mode === 'register' && (
                  <>
                    <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Ayesha Khan" autoComplete="name" /></label>
                    <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" /></label>
                  </>
                )}
                <label>Phone number
                  <div className="phone-field"><span>+1</span><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="416 555 0123" autoComplete="tel-national" /></div>
                </label>
                {error && <p className="error">{error}</p>}
                <button className="btn btn-gold btn-block" type="submit">Send verification code</button>
              </form>
              <div className="divider"><span>or</span></div>
              <button className="btn btn-ghost btn-block" onClick={() => { app.guestLogin(); go(next) }}>Continue as guest (demo)</button>
              <p className="hint">Guest mode skips OTP so you can test the full ordering flow.</p>
            </>
          ) : (
            <>
              <button className="back-link" onClick={() => { setStep('details'); setError('') }}>← Change number</button>
              <h1 className="display">Verify your phone</h1>
              <p className="muted">Enter the 6-digit code sent to <strong className="text-light">{phone}</strong>.</p>
              <form onSubmit={verify} className="form">
                <OtpInput value={otp} onChange={setOtp} />
                {error && <p className="error">{error}</p>}
                <button className="btn btn-gold btn-block" type="submit">Verify &amp; continue</button>
                <button type="button" className="btn btn-ghost btn-block" disabled={cooldown > 0} onClick={() => send()}>
                  {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                </button>
              </form>
              <p className="hint">Demo: the code appears in the SMS notification at the bottom right.</p>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export function StaffLogin() {
  const { staffLogin } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const u = staffLogin(email, password)
    if (!u) return setError('Invalid email or password.')
    go(u.role === 'admin' ? '/admin' : '/coordinator')
  }
  return (
    <section className="auth">
      <div className="auth-media">
        <Img src={IMG.heritage} alt="" />
        <div className="auth-media-copy">
          <span className="eyebrow">Staff portal</span>
          <h2 className="display-lg">Store operations<br />&amp; head office.</h2>
        </div>
      </div>
      <div className="auth-panel">
        <div className="auth-box">
          <Logo small />
          <h1 className="display">Staff sign in</h1>
          <p className="muted">For store coordinators and Head Office administrators.</p>
          <form onSubmit={submit} className="form">
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
            <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
            {error && <p className="error">{error}</p>}
            <button className="btn btn-gold btn-block" type="submit">Sign in</button>
          </form>
          <div className="demo-creds">
            <strong>Demo accounts</strong>
            <button type="button" onClick={() => { setEmail('admin@iqbalfoods.demo'); setPassword('admin123') }}>Head Office · admin@iqbalfoods.demo / admin123</button>
            <button type="button" onClick={() => { setEmail('thorncliffe@iqbalfoods.demo'); setPassword('coord123') }}>Coordinator · thorncliffe@iqbalfoods.demo / coord123</button>
          </div>
        </div>
      </div>
    </section>
  )
}
