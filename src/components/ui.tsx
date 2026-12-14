import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import type { ReactNode } from 'react'
import { useApp, go } from '../state'
import { STATUS_TONE } from '../data'
import type { OrderStatus } from '../data'
import { SearchTrigger } from './Search'

/** Image with graceful fallback if a remote photo fails to load. */
export function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <div className={`img-fallback ${className ?? ''}`} role="img" aria-label={alt}><span>{alt}</span></div>
  return <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />
}

export function Logo({ small }: { small?: boolean }) {
  return (
    <a href="#/" className={`logo ${small ? 'logo-sm' : ''}`} aria-label="Iqbal Foods home">
      <span className="logo-mark">If.</span>
      <span className="logo-text">
        <strong>IQBAL FOODS</strong>
        <em>Halal Butchery</em>
      </span>
    </a>
  )
}

export function Stars() {
  return <div className="stars" aria-hidden>★ ★ ★</div>
}

export function SectionHead({ eyebrow, title, text, center }: { eyebrow?: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={`section-head ${center ? 'center' : ''}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2 className="display">{title}</h2>
      {center && <Stars />}
      {text && <p className="muted">{text}</p>}
    </div>
  )
}

export function TopBar() {
  const { selectedStore } = useApp()
  return (
    <div className="topbar">
      <div className="container topbar-inner">
        <span>⌖ {selectedStore ? `${selectedStore.name} · ${selectedStore.address}` : '100% Zabiha Halal · Hand-cut daily'}</span>
        <span className="topbar-right">
          <span>☏ {selectedStore?.phone ?? 'Order online · Same-day pickup'}</span>
          <a href="#/staff">Staff login</a>
        </span>
      </div>
    </div>
  )
}

const ROLE_LABEL = { customer: 'Customer', owner: 'Shop owner', coordinator: 'Coordinator', admin: 'Head Office' } as const

/** Scroll to a home-page section. From any other page, go home first and wait for the section to mount. */
function goToSection(id: string) {
  const scroll = () => {
    const el = document.getElementById(id)
    if (!el) return false
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' })
    return true
  }
  const onHome = location.hash === '' || location.hash === '#/' || location.hash === '#'
  if (onHome && scroll()) return
  location.hash = '#/'
  let tries = 0
  const t = window.setInterval(() => {
    // wait past the route-change scroll reset and ScrollTrigger refresh
    if (++tries > 3 && scroll()) window.clearInterval(t)
    else if (tries > 30) window.clearInterval(t)
  }, 150)
}

export function Header() {
  const { user, logout } = useApp()
  const [open, setOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileMenu = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const [farmInView, setOnFarm] = useState(false)
  const onFarm = farmInView && (location.hash === '#/' || location.hash === '')

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 40)
      // "Our Farm" is active while the farm section covers the middle of the screen
      const farm = document.getElementById('farm')
      const r = farm?.getBoundingClientRect()
      const mid = window.innerHeight / 2
      setOnFarm(!!r && r.top <= mid && r.bottom >= mid)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('hashchange', on)
    window.addEventListener('resize', on)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('hashchange', on)
      window.removeEventListener('resize', on)
    }
  }, [])

  useEffect(() => {
    const menu = profileMenu.current
    if (!profileOpen || !menu) return
    const ctx = gsap.context(() => {
      gsap.fromTo(menu, { autoAlpha: 0, y: -10, scale: 0.96 }, {
        autoAlpha: 1, y: 0, scale: 1, duration: 0.28, ease: 'power3.out',
      })
      gsap.fromTo(menu.querySelectorAll('a, button'), { autoAlpha: 0, x: -8 }, {
        autoAlpha: 1, x: 0, duration: 0.22, stagger: 0.05, delay: 0.06, ease: 'power2.out',
      })
    }, profileMenu)
    return () => ctx.revert()
  }, [profileOpen])

  const links: [string, string][] = [
    ['Home', '#/'],
    ['Stores', '#/stores'],
    ['Our Farm', '#farm'],
  ]
  if (user?.role === 'coordinator') links.push(['Coordinator', '#/coordinator'])
  if (user?.role === 'admin') links.push(['Head Office', '#/admin'])
  if (user?.role === 'owner') links.push(['My Shop', '#/owner'])

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container header-inner">
        <Logo />
        <nav className={`nav ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
          {links.map(([l, h]) => h === '#farm'
            ? <a key={l} href="#/" className={onFarm ? 'active' : ''} onClick={(e) => { e.preventDefault(); goToSection('farm') }}>{l}</a>
            : <a key={l} href={h} className={(h === '#/' ? (location.hash === '#/' || location.hash === '') && !onFarm : location.hash === h) ? 'active' : ''}>{l}</a>)}
          {!user && <a href="#/get-started" className="nav-only-mobile">Get started</a>}
        </nav>
        <div className="header-actions">
          <SearchTrigger />
          {user ? (
            <div className="profile-menu-wrap">
              <button className="profile-toggle" aria-expanded={profileOpen} aria-haspopup="menu" onClick={() => setProfileOpen((value) => !value)}>
                <span className="profile-avatar" aria-hidden>{(user.name || user.email || '?')[0].toUpperCase()}</span>
                <span className="profile-label">{user.name.split(' ')[0] || 'Account'}</span><span className="profile-chevron" aria-hidden>⌄</span>
              </button>
              {profileOpen && (
                <div className="profile-menu" ref={profileMenu} role="menu">
                  <span className="profile-menu-title">{ROLE_LABEL[user.role]}</span>
                  {user.role === 'customer' && <a href="#/orders" role="menuitem" onClick={() => setProfileOpen(false)}>My Orders</a>}
                  {user.role === 'owner' && <a href="#/owner" role="menuitem" onClick={() => setProfileOpen(false)}>Dashboard</a>}
                  {user.role === 'owner' && <a href="#/owner?tab=storefront" role="menuitem" onClick={() => setProfileOpen(false)}>Storefront</a>}
                  {user.role === 'coordinator' && <a href="#/coordinator" role="menuitem" onClick={() => setProfileOpen(false)}>Coordinator</a>}
                  {user.role === 'admin' && <a href="#/admin" role="menuitem" onClick={() => setProfileOpen(false)}>Head Office</a>}
                  <button role="menuitem" onClick={() => { setProfileOpen(false); logout(); go('/') }}>Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <div className="auth-actions">
              <a className="auth-signin hide-sm" href="#/get-started?signin=1">Sign in</a>
              <a className="btn btn-gold btn-sm" href="#/get-started">Get started</a>
            </div>
          )}
          <button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}><span /><span /><span /></button>
        </div>
      </div>
    </header>
  )
}

export function Footer() {
  const { db } = useApp()
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo />
          <p className="muted mt">Fresh, hand-cut halal meat prepared to your exact preference — order online and pick up at your nearest Iqbal Foods store.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <a href="#/stores">Choose a store</a>
          <a href="#/orders">My orders</a>
          <a href="#/cart">Cart</a>
        </div>
        <div>
          <h4>Our stores</h4>
          {db.stores.filter((s) => s.active).map((s) => <a key={s.id} href={`#/store/${s.id}/shop`}>{s.area}</a>)}
        </div>
        <div>
          <h4>Pickup hours</h4>
          <p className="muted">Same-day pickup<br />10 AM – 10 PM</p>
          <a href="#/staff">Staff portal</a>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Iqbal Foods. All rights reserved.</span>
        <a className="dh-credit" href="https://digitalheroesco.com/" target="_blank" rel="noopener noreferrer">
          <span>Made with ❤️ by Digital Heroes</span>
          <img src="/brand/dh-logo-dark.webp" alt="Digital Heroes" width="96" height="36" />
        </a>
      </div>
    </footer>
  )
}

export function Modal({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose?: () => void; wide?: boolean }) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', on)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', on); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3 className="display-sm">{title}</h3>
          {onClose && <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>}
        </div>
        {children}
      </div>
    </div>
  )
}

export function Toasts() {
  const { toasts, dismissToast } = useApp()
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast" onClick={() => dismissToast(t.id)}>
          <strong>{t.title}</strong>
          <p>{t.text}</p>
        </div>
      ))}
    </div>
  )
}

const TEXT_SCALE_KEY = 'iqbal-foods-text-scale'
const TEXT_SCALE_MIN = 1
const TEXT_SCALE_MAX = 2
const TEXT_SCALE_STEP = 0.1

/** Persistent site-wide text sizing controls for accessibility. */
export function TextSizeControl() {
  const [scale, setScale] = useState(() => {
    const saved = Number(localStorage.getItem(TEXT_SCALE_KEY))
    return Number.isFinite(saved) ? Math.min(TEXT_SCALE_MAX, Math.max(TEXT_SCALE_MIN, saved)) : TEXT_SCALE_MIN
  })

  useEffect(() => {
    document.documentElement.style.setProperty('--text-scale', String(scale))
    localStorage.setItem(TEXT_SCALE_KEY, String(scale))
  }, [scale])

  const changeScale = (amount: number) => {
    setScale((current) => Math.min(TEXT_SCALE_MAX, Math.max(TEXT_SCALE_MIN, Number((current + amount).toFixed(1)))))
  }

  return (
    <div className="text-size-control" role="group" aria-label="Text size controls">
      <span className="text-size-label">Text size</span>
      <button type="button" onClick={() => changeScale(-TEXT_SCALE_STEP)} disabled={scale <= TEXT_SCALE_MIN} aria-label="Decrease text size" title="Decrease text size">A−</button>
      <button type="button" className="text-size-reset" onClick={() => setScale(TEXT_SCALE_MIN)} aria-label={`Reset text size, currently ${Math.round(scale * 100)} percent`} title="Reset text size">
        {Math.round(scale * 100)}%
      </button>
      <button type="button" onClick={() => changeScale(TEXT_SCALE_STEP)} disabled={scale >= TEXT_SCALE_MAX} aria-label="Increase text size" title="Increase text size">A+</button>
    </div>
  )
}

const FONT_KEY = 'iqbal-foods-font'
const FONT_OPTIONS = [
  { id: 'heritage', name: 'Heritage', description: 'Elegant & classic', serif: "'Cormorant Garamond', Georgia, serif", sans: "'Jost', system-ui, sans-serif" },
  { id: 'editorial', name: 'Editorial', description: 'Premium & timeless', serif: "'Playfair Display', Georgia, serif", sans: "'DM Sans', system-ui, sans-serif" },
  { id: 'modern', name: 'Modern', description: 'Clean & confident', serif: "'Outfit', system-ui, sans-serif", sans: "'Outfit', system-ui, sans-serif" },
  { id: 'warm', name: 'Warm', description: 'Refined & welcoming', serif: "'Libre Baskerville', Georgia, serif", sans: "'Lato', system-ui, sans-serif" },
  { id: 'couture', name: 'Couture', description: 'Luxury & striking', serif: "'Bodoni Moda', Georgia, serif", sans: "'Manrope', system-ui, sans-serif" },
]

/** Opens a separate font-selection dialog and applies the chosen pairing globally. */
export function FontPicker() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(() => localStorage.getItem(FONT_KEY) ?? FONT_OPTIONS[0].id)

  useEffect(() => {
    const option = FONT_OPTIONS.find((font) => font.id === selected) ?? FONT_OPTIONS[0]
    document.documentElement.style.setProperty('--serif', option.serif)
    document.documentElement.style.setProperty('--sans', option.sans)
    localStorage.setItem(FONT_KEY, option.id)
  }, [selected])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <button className="font-picker-trigger" type="button" onClick={() => setOpen(true)} aria-label="Choose site font" title="Choose site font">
        <span aria-hidden="true">Aa</span><span>Font</span>
      </button>
      {open && (
        <div className="font-dialog-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <section className="font-dialog" role="dialog" aria-modal="true" aria-labelledby="font-dialog-title" onClick={(event) => event.stopPropagation()}>
            <div className="font-dialog-head">
              <div><span className="eyebrow">Personalise your experience</span><h2 id="font-dialog-title">Choose a font</h2></div>
              <button className="icon-btn" type="button" onClick={() => setOpen(false)} aria-label="Close font picker">×</button>
            </div>
            <p className="font-dialog-copy">Select a style for the entire Iqbal Foods website.</p>
            <div className="font-options">
              {FONT_OPTIONS.map((font) => (
                <button key={font.id} type="button" className={`font-option ${selected === font.id ? 'selected' : ''}`} onClick={() => { setSelected(font.id); setOpen(false) }}>
                  <span className="font-option-preview" style={{ fontFamily: font.serif }}>Iqbal Foods</span>
                  <span className="font-option-meta"><strong>{font.name}</strong><small>{font.description}</small></span>
                  {selected === font.id && <span className="font-option-check" aria-label="Selected">✓</span>}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  )
}

const THEME_KEY = 'iqbal-foods-theme'
const THEME_OPTIONS = [
  { id: 'noir', name: 'Heritage Noir', description: 'Charcoal & gold — the original dry-aged look', swatch: ['#0f0d0b', '#1b1714', '#c8a165'], meta: '#0f0d0b' },
  { id: 'emerald', name: 'Zabiha Emerald', description: 'Deep halal green & brass', swatch: ['#0c1612', '#14241e', '#c9a45c'], meta: '#0c1612' },
  { id: 'paper', name: "Butcher's Paper", description: 'Warm cream & oxblood, classic counter', swatch: ['#f6f1e8', '#fffdf9', '#8e2a22'], meta: '#f6f1e8' },
  { id: 'market', name: 'Market Fresh', description: 'Clean white & fresh red, app-style', swatch: ['#ffffff', '#f6f6f3', '#d1253a'], meta: '#ffffff' },
]

/** Floating colour-theme switcher; the choice is stored and applied to every page via data-theme. */
export function ThemePicker() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY)
    return THEME_OPTIONS.some((t) => t.id === saved) ? saved! : THEME_OPTIONS[0].id
  })

  useEffect(() => {
    const theme = THEME_OPTIONS.find((t) => t.id === selected) ?? THEME_OPTIONS[0]
    document.documentElement.dataset.theme = theme.id
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.meta)
    localStorage.setItem(THEME_KEY, theme.id)
  }, [selected])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <>
      <button className="theme-picker-trigger" type="button" onClick={() => setOpen(true)} aria-label="Choose colour theme" title="Choose colour theme">
        <span className="theme-dot" aria-hidden="true" /><span>Theme</span>
      </button>
      {open && (
        <div className="font-dialog-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <section className="font-dialog" role="dialog" aria-modal="true" aria-labelledby="theme-dialog-title" onClick={(event) => event.stopPropagation()}>
            <div className="font-dialog-head">
              <div><span className="eyebrow">Personalise your experience</span><h2 id="theme-dialog-title">Choose a theme</h2></div>
              <button className="icon-btn" type="button" onClick={() => setOpen(false)} aria-label="Close theme picker">×</button>
            </div>
            <p className="font-dialog-copy">Pick a colour palette for the entire Iqbal Foods website.</p>
            <div className="font-options">
              {THEME_OPTIONS.map((theme) => (
                <button key={theme.id} type="button" className={`font-option theme-option ${selected === theme.id ? 'selected' : ''}`} onClick={() => { setSelected(theme.id); setOpen(false) }}>
                  <span className="theme-swatch" aria-hidden="true">{theme.swatch.map((c) => <i key={c} style={{ background: c }} />)}</span>
                  <span className="font-option-meta"><strong>{theme.name}</strong><small>{theme.description}</small></span>
                  {selected === theme.id && <span className="font-option-check" aria-label="Selected">✓</span>}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}
    </>
  )
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge-${STATUS_TONE[status]}`}>{status}</span>
}

export function PageHero({ title, eyebrow, image, children }: { title: string; eyebrow?: string; image: string; children?: ReactNode }) {
  return (
    <section className="page-hero">
      <Img src={image} alt="" className="page-hero-bg" />
      <div className="page-hero-overlay" />
      <div className="container page-hero-inner">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="display-lg">{title}</h1>
        <Stars />
        {children}
      </div>
    </section>
  )
}

export function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <h3 className="display-sm">{title}</h3>
      <p className="muted">{text}</p>
      {action}
    </div>
  )
}
