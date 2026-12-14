import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useApp, useRoute, go } from '../state'
import { kg, money } from '../data'
import type { CartItem } from '../data'
import { Img } from './ui'

const ADDED = 'cart:added'
const OPEN = 'cart:open'

/* eslint-disable react-refresh/only-export-components */
/** Call after an item is added: shows the "added" card and flies it into the bag. */
export function announceAdded(item: CartItem) {
  window.dispatchEvent(new CustomEvent<CartItem>(ADDED, { detail: item }))
}
/** Opens the side bag panel from anywhere. */
export function openCart() {
  window.dispatchEvent(new Event(OPEN))
}
/* eslint-enable react-refresh/only-export-components */

// Routes where the floating bag would be noise (checkout flow, auth, staff dashboards).
const HIDE_ON = new Set(['cart', 'checkout', 'login', 'staff', 'get-started', 'owner', 'coordinator', 'admin'])
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const BagIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
  </svg>
)

/** Floating bag button, "added to bag" fly animation and the right-hand bag panel. */
export function CartUI() {
  const { db, selectedStore, user, setQty, removeFromCart, guestLogin } = useApp()
  const { parts } = useRoute()
  const cart = db.cart
  const count = cart.reduce((s, c) => s + c.qty, 0)
  const total = cart.reduce((s, c) => s + c.unitPrice * c.qty, 0)
  const visible = !HIDE_ON.has(parts[0] ?? '')

  const [shown, setShown] = useState(false)
  const [fly, setFly] = useState<{ id: number; item: CartItem } | null>(null)
  const bag = useRef<HTMLButtonElement>(null)
  const flyRoot = useRef<HTMLDivElement>(null)
  const drawerRoot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onAdded = (e: Event) => setFly({ id: Date.now(), item: (e as CustomEvent<CartItem>).detail })
    const onOpen = () => setShown(true)
    window.addEventListener(ADDED, onAdded)
    window.addEventListener(OPEN, onOpen)
    return () => { window.removeEventListener(ADDED, onAdded); window.removeEventListener(OPEN, onOpen) }
  }, [])

  // Bag button entrance.
  useLayoutEffect(() => {
    if (!visible || !bag.current || reduceMotion()) return
    const tween = gsap.fromTo(bag.current, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55, ease: 'back.out(2)', delay: 0.2 })
    return () => { tween.kill(); gsap.set(bag.current, { clearProps: 'all' }) }
  }, [visible])

  const bounceBag = () => {
    const el = bag.current
    if (!el) return
    gsap.timeline()
      .to(el, { scale: 1.28, duration: 0.14, ease: 'power2.out' })
      .to(el, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.35)' })
    const badge = el.querySelector('.bag-count')
    if (badge) gsap.fromTo(badge, { scale: 1.9 }, { scale: 1, duration: 0.5, ease: 'back.out(3)' })
    gsap.fromTo(el.querySelector('.bag-ring'), { scale: 0.8, autoAlpha: 0.7 }, { scale: 1.9, autoAlpha: 0, duration: 0.7, ease: 'power2.out' })
  }

  // "Added to bag" card: pops in big, then shrinks and flies into the floating bag.
  useLayoutEffect(() => {
    const root = flyRoot.current
    if (!fly || !root) return
    const done = () => { bounceBag(); setFly(null) }
    if (reduceMotion()) {
      const t = window.setTimeout(done, 900)
      return () => window.clearTimeout(t)
    }
    const card = root.querySelector('.fly-card') as HTMLElement
    const bagRect = bag.current?.getBoundingClientRect()
    const dx = bagRect ? bagRect.left + bagRect.width / 2 - window.innerWidth / 2 : 0
    const dy = bagRect ? bagRect.top + bagRect.height / 2 - window.innerHeight / 2 : 60
    const ctx = gsap.context(() => {
      gsap.set(card, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.65, autoAlpha: 0 })
      gsap.timeline({ onComplete: done })
        .to('.fly-dim', { autoAlpha: 1, duration: 0.25 }, 0)
        .to(card, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0)
        .fromTo('.fly-check', { scale: 0, rotate: -120 }, { scale: 1, rotate: 0, duration: 0.55, ease: 'back.out(2.4)' }, 0.15)
        .fromTo('.fly-text > *', { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, stagger: 0.07, ease: 'power2.out' }, 0.25)
        .addLabel('go', '+=0.55')
        .to('.fly-dim', { autoAlpha: 0, duration: 0.45 }, 'go')
        .to(card, { x: dx, y: dy, scale: 0.08, autoAlpha: 0.3, duration: 0.75, ease: 'power3.in' }, 'go')
    }, root)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fly?.id])

  // Side panel entrance.
  useLayoutEffect(() => {
    const root = drawerRoot.current
    if (!shown || !root) return
    const ctx = gsap.context(() => {
      if (reduceMotion()) return
      gsap.fromTo('.cd-backdrop', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 })
      gsap.fromTo('.cd-panel', { xPercent: 100 }, { xPercent: 0, duration: 0.6, ease: 'power4.out' })
      gsap.from('.cd-head > *', { y: -12, autoAlpha: 0, duration: 0.4, stagger: 0.08, delay: 0.25, ease: 'power2.out' })
      gsap.from('.cd-item, .cd-empty', { x: 48, autoAlpha: 0, duration: 0.5, stagger: 0.08, delay: 0.3, ease: 'power3.out' })
      gsap.from('.cd-foot', { y: 30, autoAlpha: 0, duration: 0.5, delay: 0.4, ease: 'power3.out' })
    }, root)
    return () => ctx.revert()
  }, [shown])

  const close = (after?: () => void) => {
    const root = drawerRoot.current
    const finish = () => { setShown(false); after?.() }
    if (!root || reduceMotion()) return finish()
    gsap.to(root.querySelector('.cd-panel'), { xPercent: 100, duration: 0.4, ease: 'power3.in' })
    gsap.to(root.querySelector('.cd-backdrop'), { autoAlpha: 0, duration: 0.4, onComplete: finish })
  }
  const closeRef = useRef(close)
  useEffect(() => { closeRef.current = close })

  useEffect(() => {
    if (!shown) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    const onHash = () => setShown(false)
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); window.removeEventListener('hashchange', onHash) }
  }, [shown])

  const removeItem = (key: string) => {
    const el = drawerRoot.current?.querySelector(`[data-key="${key}"]`)
    if (!el || reduceMotion()) return removeFromCart(key)
    gsap.to(el, { x: 70, autoAlpha: 0, duration: 0.25, ease: 'power2.in' })
    gsap.to(el, { height: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0, duration: 0.3, delay: 0.2, ease: 'power2.inOut', onComplete: () => removeFromCart(key) })
  }

  const checkout = () => close(() => go(user ? '/checkout' : '/login?next=/checkout'))
  const guest = () => close(() => { guestLogin(); go('/checkout') })
  const shopHref = selectedStore ? `#/store/${selectedStore.id}/shop` : '#/stores'

  return (
    <>
      {visible && (
        <button ref={bag} type="button" className="bag-fab" onClick={() => setShown(true)} aria-label={`Open bag, ${count} items`}>
          <span className="bag-ring" aria-hidden />
          <BagIcon />
          {count > 0 && <span className="bag-count">{count}</span>}
        </button>
      )}

      {fly && createPortal(
        <div className="fly-root" ref={flyRoot} aria-live="polite">
          <div className="fly-dim" />
          <div className="fly-card">
            <div className="fly-img"><Img src={fly.item.image} alt="" /><span className="fly-check" aria-hidden>✓</span></div>
            <div className="fly-text">
              <span className="eyebrow">Added to your bag</span>
              <strong>{fly.item.name}</strong>
              <small>{kg(fly.item.weight)} · {fly.item.cut}{fly.item.qty > 1 ? ` · × ${fly.item.qty}` : ''}</small>
              <b>{money(fly.item.unitPrice * fly.item.qty)}</b>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {shown && createPortal(
        <div className="cd-root" ref={drawerRoot} role="dialog" aria-modal="true" aria-label="Your bag">
          <div className="cd-backdrop" onClick={() => close()} />
          <aside className="cd-panel">
            <header className="cd-head">
              <div>
                <span className="eyebrow">{selectedStore ? `Pickup · ${selectedStore.area}` : 'Pickup order'}</span>
                <h2>Your Bag <em>{count}</em></h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => close()} aria-label="Close bag">✕</button>
            </header>

            {cart.length ? (
              <>
                <div className="cd-list">
                  {cart.map((c) => (
                    <div className="cd-item" key={c.key} data-key={c.key}>
                      <div className="cd-img"><Img src={c.image} alt={c.name} /></div>
                      <div className="cd-info">
                        <h4>{c.name}</h4>
                        <p className="muted small">{kg(c.weight)} · {c.cut}</p>
                        <p className="muted small">{c.cleaning} · {c.portion}</p>
                        <div className="cd-actions">
                          <div className="qty qty-sm">
                            <button type="button" onClick={() => setQty(c.key, c.qty - 1)} disabled={c.qty <= 1} aria-label="Decrease quantity">−</button>
                            <span>{c.qty}</span>
                            <button type="button" onClick={() => setQty(c.key, c.qty + 1)} aria-label="Increase quantity">+</button>
                          </div>
                          <button type="button" className="text-btn" onClick={() => removeItem(c.key)}>Remove</button>
                        </div>
                      </div>
                      <strong className="cd-price">{money(c.unitPrice * c.qty)}</strong>
                    </div>
                  ))}
                </div>
                <footer className="cd-foot">
                  <div className="cd-total"><span>Estimated total</span><strong>{money(total)}</strong></div>
                  <p className="muted small">Pay in store at pickup. Final price is set by the weighed cut.</p>
                  <button type="button" className="btn btn-gold btn-block" onClick={checkout}>{user ? 'Proceed to checkout' : 'Sign in to checkout'} →</button>
                  {!user && <button type="button" className="btn btn-ghost btn-block" onClick={guest}>Checkout as guest (demo)</button>}
                  <a className="link-underline" href="#/cart" onClick={() => close()}>View full cart</a>
                </footer>
              </>
            ) : (
              <div className="cd-empty">
                <div className="cd-empty-icon"><BagIcon /></div>
                <h3 className="display-sm">Your bag is empty</h3>
                <p className="muted">Choose your cuts from the counter and they'll appear here.</p>
                <a className="btn btn-gold" href={shopHref} onClick={() => close()}>Start shopping</a>
              </div>
            )}
          </aside>
        </div>,
        document.body,
      )}
    </>
  )
}
