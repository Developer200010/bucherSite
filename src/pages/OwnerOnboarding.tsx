import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import gsap from 'gsap'
import { useApp, go } from '../state'
import { CATEGORY_IMAGES, IMG, PLATFORM_COMMISSION, money } from '../data'
import type { Category, Store } from '../data'
import { Img, Logo } from '../components/ui'
import { CategoryPicker, GalleryPicker, HOURS, LogoPicker, hourLabel, normalizePhone } from '../components/ShopFields'

const STEPS = [
  { title: 'Your account', sub: 'Who runs the shop', image: IMG.heritage },
  { title: 'Shop details', sub: 'Name, location & hours', image: IMG.rawBeef },
  { title: 'Brand & storefront', sub: 'Logo and landing images', image: IMG.spices },
  { title: 'What you sell', sub: 'Your categories', image: IMG.lamb },
  { title: 'Plan & launch', sub: 'Platform fee and review', image: IMG.plated },
]

const FEE_PCT = `${Math.round(PLATFORM_COMMISSION * 100)}%`
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function OwnerOnboarding() {
  const app = useApp()
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Store | null>(null)
  const [owner, setOwner] = useState({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [shop, setShop] = useState({ name: '', description: '', area: '', address: '', phone: '', openHour: 9, closeHour: 21 })
  const [logo, setLogo] = useState<string>()
  const [gallery, setGallery] = useState<string[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [agree, setAgree] = useState(false)

  const root = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const dir = useRef(1)
  const animating = useRef(false)

  // Already an owner? Send them to their dashboard.
  useEffect(() => { if (app.user?.role === 'owner' && !done) go('/owner') }, [app.user, done])

  // Intro: rail + first step rise in.
  useLayoutEffect(() => {
    if (reduceMotion() || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('.onb-rail-inner > *', { autoAlpha: 0, y: 18, duration: 0.7, stagger: 0.08, ease: 'power3.out' })
      gsap.from('.onb-steps li', { autoAlpha: 0, x: -14, duration: 0.5, stagger: 0.06, delay: 0.25, ease: 'power2.out' })
    }, root)
    return () => ctx.revert()
  }, [])

  // Each step: content slides in from the travel direction, progress + imagery follow.
  useLayoutEffect(() => {
    if (!root.current || done) return
    const reduce = reduceMotion()
    const ctx = gsap.context(() => {
      const d = reduce ? 0 : 1
      gsap.fromTo('.onb-panel [data-anim]', { autoAlpha: 0, x: 26 * dir.current }, {
        autoAlpha: 1, x: 0, duration: 0.5 * d, stagger: 0.05 * d, ease: 'power3.out',
        onComplete: () => {
          animating.current = false
          if (window.matchMedia('(min-width: 961px)').matches) panel.current?.querySelector<HTMLElement>('input:not([hidden]):not([type=checkbox]), textarea, select')?.focus({ preventScroll: true })
        },
      })
      gsap.to('.onb-steps-fill', { scaleY: step / (STEPS.length - 1), duration: 0.6 * d, ease: 'power2.inOut' })
      gsap.to('.onb-mbar-fill', { scaleX: (step + 1) / STEPS.length, duration: 0.6 * d, ease: 'power2.inOut' })
      gsap.utils.toArray<HTMLElement>('.onb-media > *').forEach((el, i) => {
        gsap.to(el, { autoAlpha: i === step ? 1 : 0, scale: i === step ? 1 : 1.06, duration: 0.9 * d, ease: 'power2.out' })
      })
      gsap.fromTo(`.onb-steps li:nth-child(${step + 2}) .onb-dot`, { scale: 0.6 }, { scale: 1, duration: 0.45 * d, ease: 'back.out(2.4)' })
    }, root)
    // kill (not revert) so progress/imagery continue from where they are on the next step
    return () => ctx.kill()
  }, [step, done])

  // Success screen: draw the check, then reveal copy.
  useLayoutEffect(() => {
    if (!done || !root.current) return
    const d = reduceMotion() ? 0 : 1
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
      tl.from('.onb-success-ring', { scale: 0.4, autoAlpha: 0, duration: 0.5 * d, ease: 'back.out(1.8)' })
        .fromTo('.onb-success-ring path', { strokeDashoffset: 40 }, { strokeDashoffset: 0, duration: 0.5 * d }, '-=0.1')
        .from('.onb-success [data-anim]', { autoAlpha: 0, y: 16, duration: 0.5 * d, stagger: 0.07 * d }, '-=0.2')
    }, root)
    return () => ctx.revert()
  }, [done])

  const goTo = (to: number) => {
    if (animating.current || to === step) return
    setError('')
    dir.current = to > step ? 1 : -1
    if (reduceMotion() || !panel.current) { setStep(to); return }
    animating.current = true
    gsap.to(panel.current.querySelectorAll('[data-anim]'), {
      autoAlpha: 0, x: -20 * dir.current, duration: 0.22, stagger: 0.02, ease: 'power2.in',
      onComplete: () => setStep(to),
    })
  }

  const validate = (s: number): string => {
    if (s === 0) {
      if (owner.name.trim().length < 2) return 'Please enter your full name.'
      if (!/^\S+@\S+\.\S+$/.test(owner.email)) return 'Please enter a valid email address.'
      if (app.emailTaken(owner.email)) return 'An account with this email already exists. Sign in instead.'
      if (!normalizePhone(owner.phone)) return 'Enter a valid phone number (10 digits).'
      if (owner.password.length < 6) return 'Password must be at least 6 characters.'
      if (owner.password !== owner.confirm) return 'Passwords do not match.'
    }
    if (s === 1) {
      if (shop.name.trim().length < 2) return 'Please enter your shop name.'
      if (shop.description.trim().length < 20) return 'Add a short description (at least 20 characters) so customers know what makes you special.'
      if (!shop.area.trim() || !shop.address.trim()) return 'Please add your neighbourhood and full address.'
      if (!normalizePhone(shop.phone)) return 'Enter a valid shop phone number.'
      if (shop.closeHour <= shop.openHour) return 'Closing time must be after opening time.'
    }
    if (s === 3 && !categories.length) return 'Select at least one category you sell.'
    if (s === 4 && !agree) return `Please accept the ${FEE_PCT} platform fee and partner terms to continue.`
    return ''
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const err = validate(step)
    if (err) { setError(err); return }
    if (step < STEPS.length - 1) return goTo(step + 1)
    const store = app.registerOwner(
      { name: owner.name.trim(), email: owner.email, phone: normalizePhone(owner.phone), password: owner.password },
      {
        name: shop.name.trim(), description: shop.description.trim(), area: shop.area.trim(), address: shop.address.trim(),
        phone: normalizePhone(shop.phone), openHour: shop.openHour, closeHour: shop.closeHour,
        image: gallery[0] ?? CATEGORY_IMAGES[categories[0]], logo, gallery, categories,
      },
    )
    setDone(store)
  }

  return (
    <section className="onb" ref={root}>
      <aside className="onb-rail" aria-hidden={!!done}>
        <div className="onb-media">{STEPS.map((s, i) => <Img key={i} src={s.image} alt="" />)}</div>
        <div className="onb-rail-inner">
          <Logo small />
          <span className="eyebrow">Partner with Iqbal Foods</span>
          <h2 className="display">Open your shop online</h2>
          <ol className="onb-steps">
            <span className="onb-steps-track" aria-hidden><span className="onb-steps-fill" /></span>
            {STEPS.map((s, i) => (
              <li key={i} className={done || i < step ? 'done' : i === step ? 'now' : ''}>
                <button type="button" disabled={!!done || i > step} onClick={() => goTo(i)}>
                  <span className="onb-dot">{done || i < step ? '✓' : i + 1}</span>
                  <span><strong>{s.title}</strong><small>{s.sub}</small></span>
                </button>
              </li>
            ))}
          </ol>
          <p className="onb-fee-note">{FEE_PCT} platform fee per order · No setup cost</p>
        </div>
      </aside>

      <div className="onb-main">
        {done ? (
          <div className="onb-success" role="status">
            <svg className="onb-success-ring" viewBox="0 0 52 52" aria-hidden>
              <circle cx="26" cy="26" r="24" />
              <path d="M15 27l7 7 15-15" strokeDasharray="40" />
            </svg>
            <span className="eyebrow" data-anim>Account created</span>
            <h1 className="display" data-anim>{done.name} is live</h1>
            <p className="muted" data-anim>Your owner account and storefront are ready. Customers can now find {done.name} in the store list. Set up your storefront, invite coordinators and track customers from your dashboard.</p>
            <div className="onb-success-actions" data-anim>
              <a className="btn btn-gold" href="#/owner">Go to dashboard</a>
              <a className="btn btn-ghost" href={`#/store/${done.id}/shop`}>View storefront</a>
            </div>
          </div>
        ) : (
          <form className="onb-form" onSubmit={submit} noValidate>
            <div className="onb-mbar" aria-hidden>
              <span>Step {step + 1} of {STEPS.length} · {STEPS[step].title}</span>
              <div className="onb-mbar-track"><span className="onb-mbar-fill" /></div>
            </div>

            <div className="onb-panel" ref={panel}>
              {step === 0 && (
                <>
                  <StepHead n={1} title="Create your owner account" text="You'll use these details to sign in and manage your shop." />
                  <div className="grid-2" data-anim>
                    <Field label="Full name"><input value={owner.name} onChange={(e) => setOwner({ ...owner, name: e.target.value })} autoComplete="name" placeholder="e.g. Iqbal Hussain" /></Field>
                    <Field label="Phone number"><input type="tel" value={owner.phone} onChange={(e) => setOwner({ ...owner, phone: e.target.value })} autoComplete="tel-national" placeholder="416 555 0123" /></Field>
                  </div>
                  <div data-anim><Field label="Email"><input type="email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} autoComplete="email" placeholder="you@yourshop.com" /></Field></div>
                  <div className="grid-2" data-anim>
                    <Field label="Password"><input type="password" value={owner.password} onChange={(e) => setOwner({ ...owner, password: e.target.value })} autoComplete="new-password" placeholder="At least 6 characters" /></Field>
                    <Field label="Confirm password"><input type="password" value={owner.confirm} onChange={(e) => setOwner({ ...owner, confirm: e.target.value })} autoComplete="new-password" /></Field>
                  </div>
                  <p className="muted small" data-anim>Already have a shop? <a className="text-btn" href="#/owner/login">Sign in</a></p>
                </>
              )}

              {step === 1 && (
                <>
                  <StepHead n={2} title="Tell us about your shop" text="This appears on your storefront and in the store list." />
                  <div data-anim><Field label="Shop name"><input value={shop.name} onChange={(e) => setShop({ ...shop, name: e.target.value })} placeholder="e.g. Crescent Halal Meats" /></Field></div>
                  <div data-anim>
                    <Field label={`Description · ${shop.description.trim().length}/280`}>
                      <textarea rows={3} maxLength={280} value={shop.description} onChange={(e) => setShop({ ...shop, description: e.target.value })} placeholder="Hand-cut zabiha halal meat, cleaned to order. Family run since 1998." />
                    </Field>
                  </div>
                  <div className="grid-2" data-anim>
                    <Field label="Neighbourhood"><input value={shop.area} onChange={(e) => setShop({ ...shop, area: e.target.value })} placeholder="e.g. Scarborough" /></Field>
                    <Field label="Shop phone"><input type="tel" value={shop.phone} onChange={(e) => setShop({ ...shop, phone: e.target.value })} placeholder="416 555 0199" /></Field>
                  </div>
                  <div data-anim><Field label="Full address"><input value={shop.address} onChange={(e) => setShop({ ...shop, address: e.target.value })} autoComplete="street-address" placeholder="123 Lawrence Ave E, Toronto, ON" /></Field></div>
                  <div className="grid-2" data-anim>
                    <Field label="Opens at"><select value={shop.openHour} onChange={(e) => setShop({ ...shop, openHour: +e.target.value })}>{HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></Field>
                    <Field label="Closes at"><select value={shop.closeHour} onChange={(e) => setShop({ ...shop, closeHour: +e.target.value })}>{HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></Field>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <StepHead n={3} title="Make it yours" text="Your logo and images power your shop's own landing page. The first image becomes the cover." />
                  <div data-anim><LogoPicker value={logo} onChange={setLogo} name={shop.name} /></div>
                  <div data-anim>
                    <span className="onb-label">Storefront images <em>Recommended · up to 6</em></span>
                    <GalleryPicker value={gallery} onChange={setGallery} />
                  </div>
                  <p className="muted small" data-anim>No images yet? You can skip this and add them later from your dashboard.</p>
                </>
              )}

              {step === 3 && (
                <>
                  <StepHead n={4} title="What do you sell?" text="Choose every category you stock. Only these will appear in your shop." />
                  <CategoryPicker value={categories} onChange={setCategories} />
                  <p className="muted small" data-anim>{categories.length ? `${categories.length} selected: ${categories.join(', ')}` : 'Tap to select one or more.'}</p>
                </>
              )}

              {step === 4 && (
                <>
                  <StepHead n={5} title="Review & launch" text="Check your details, accept the platform fee and go live." />
                  <div className="onb-fee" data-anim>
                    <div className="onb-fee-rate"><strong>{FEE_PCT}</strong><span>platform fee<br />per completed order</span></div>
                    <div className="onb-fee-example">
                      <span className="eyebrow">Example</span>
                      <div className="sum-row"><span>Customer order</span><strong>{money(100)}</strong></div>
                      <div className="sum-row"><span>Platform fee ({FEE_PCT})</span><strong>− {money(100 * PLATFORM_COMMISSION)}</strong></div>
                      <div className="sum-row total"><span>You earn</span><strong>{money(100 * (1 - PLATFORM_COMMISSION))}</strong></div>
                    </div>
                    <ul className="onb-fee-points">
                      <li>No setup fee or monthly subscription</li>
                      <li>Fee applies only to completed orders</li>
                      <li>Track fees and earnings in your dashboard</li>
                    </ul>
                  </div>
                  <div className="onb-review" data-anim>
                    <ReviewRow label="Owner" onEdit={() => goTo(0)}>{owner.name} · {owner.email}</ReviewRow>
                    <ReviewRow label="Shop" onEdit={() => goTo(1)}>{shop.name} · {shop.area} · {hourLabel(shop.openHour)} – {hourLabel(shop.closeHour)}</ReviewRow>
                    <ReviewRow label="Brand" onEdit={() => goTo(2)}>{logo ? 'Logo added' : 'No logo'} · {gallery.length} image{gallery.length === 1 ? '' : 's'}</ReviewRow>
                    <ReviewRow label="Categories" onEdit={() => goTo(3)}>{categories.join(', ')}</ReviewRow>
                  </div>
                  <label className="check" data-anim>
                    <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                    <span>I agree to the {FEE_PCT} platform commission on each completed order and the Iqbal Foods partner terms.</span>
                  </label>
                </>
              )}
              {error && <p className="error" role="alert">{error}</p>}
            </div>

            <div className="onb-actions">
              {step > 0 ? <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)}>← Back</button> : <a className="btn btn-ghost" href="#/get-started">← Back</a>}
              <button type="submit" className="btn btn-gold">{step === STEPS.length - 1 ? 'Create my shop' : 'Continue →'}</button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

function StepHead({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="onb-head" data-anim>
      <span className="eyebrow">Step {n} of {STEPS.length}</span>
      <h1 className="display">{title}</h1>
      <p className="muted">{text}</p>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="onb-field">{label}{children}</label>
}

function ReviewRow({ label, children, onEdit }: { label: string; children: ReactNode; onEdit: () => void }) {
  return (
    <div className="onb-review-row">
      <span>{label}</span>
      <strong>{children}</strong>
      <button type="button" className="text-btn" onClick={onEdit}>Edit</button>
    </div>
  )
}
