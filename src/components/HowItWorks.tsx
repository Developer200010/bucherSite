import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import step1 from '../assets/booking-jou/step-1.webp'
import step2 from '../assets/booking-jou/step-2.webp'
import step3 from '../assets/booking-jou/step-3.webp'
import step4 from '../assets/booking-jou/step-4.webp'
import step5 from '../assets/booking-jou/step-5.webp'
import { Img, Stars } from './ui'

gsap.registerPlugin(ScrollTrigger)
// Avoid re-layout jumps when the mobile address bar shows/hides while pinned
ScrollTrigger.config({ ignoreMobileResize: true })

interface Step { n: string; label: string; title: string; text: string; img: string; chip: ReactNode }

const STEPS: Step[] = [
  {
    n: '01', label: 'Browse', title: 'Browse the counter', img: step1,
    text: 'Choose your nearest store and browse fresh beef, goat, lamb, chicken and fish. You only see what that counter has today, at live prices.',
    chip: (
      <>
        <span className="chip-k">Your store</span>
        <strong className="chip-v">Thorncliffe Park</strong>
        <div className="chip-row"><span className="chip-ok">● Open now</span><span>9 cuts available today</span></div>
      </>
    ),
  },
  {
    n: '02', label: 'Select', title: 'Select your cut', img: step2,
    text: 'Pick the weight, cut, cleaning and portion. See the estimated weight after cleaning before anything goes in your cart.',
    chip: (
      <>
        <span className="chip-k">Goat Curry Cut</span>
        <strong className="chip-v">2 kg · Curry cut · Extra lean</strong>
        <div className="chip-row"><span>Est. after cleaning</span><span className="chip-gold">≈ 1.7 kg</span></div>
      </>
    ),
  },
  {
    n: '03', label: 'Confirm', title: 'Confirm your order', img: step3,
    text: 'Verify your phone with a one-time SMS code, choose a same-day pickup window and place your order. No online payment needed.',
    chip: (
      <>
        <span className="chip-k">Verification code</span>
        <div className="chip-otp">{'482916'.split('').map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="chip-row"><span className="chip-ok">✓ Order IQ-TH-1101 placed</span><span className="chip-gold">4–6 PM</span></div>
      </>
    ),
  },
  {
    n: '04', label: 'On the way', title: 'On its way to the counter', img: step4,
    text: 'Our butchers prepare your order by hand. We text you when it moves into preparation and again the moment it is ready for pickup.',
    chip: (
      <>
        <span className="chip-k">Order IQ-TH-1101</span>
        <div className="chip-steps">
          <span className="done">Assigned</span><span className="done">In process</span><span className="now">Ready</span>
        </div>
        <div className="chip-row"><span>SMS sent</span><span className="chip-gold">Ready for pickup</span></div>
      </>
    ),
  },
  {
    n: '05', label: 'Received', title: 'Received & enjoyed', img: step5,
    text: 'Collect during your window and pay at the counter. Your order is marked complete and a thank-you SMS confirms it.',
    chip: (
      <>
        <span className="chip-k">Order IQ-TH-1101</span>
        <strong className="chip-v">Collected ✓</strong>
        <div className="chip-row"><span>Paid in store</span><span className="chip-ok">Complete</span></div>
      </>
    ),
  },
]

const last = STEPS.length - 1

export default function HowItWorks() {
  const root = useRef<HTMLElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      // ---------- Desktop: pinned, scrubbed story ----------
      mm.add('(min-width: 961px) and (prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(el)
        const imgs = q('.story-img')
        const media = q('.story-img > *')
        const texts = q('.story-text')
        const chips = q('.story-chip')

        gsap.set(imgs.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' })
        gsap.set(texts.slice(1), { autoAlpha: 0, yPercent: 40 })
        gsap.set(chips.slice(1), { autoAlpha: 0, y: 50, scale: 0.94 })
        gsap.set(media, { scale: 1.12 })

        // Intro: heading lines + frame rise in as the section approaches
        gsap.from(q('.story-intro > *'), {
          y: 60, autoAlpha: 0, stagger: 0.12, duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 75%' },
        })
        gsap.from(q('.story-frame'), {
          clipPath: 'inset(12% 12% 12% 12%)', duration: 1.4, ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 70%' },
        })

        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${window.innerHeight * (STEPS.length - 0.5)}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            snap: { snapTo: 'labels', duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power1.inOut' },
            onUpdate: (self) => {
              // Active step = last transition that is at least halfway through
              const anim = self.animation as gsap.core.Timeline | undefined
              if (!anim) return
              const t = anim.time()
              let i = 0
              for (let k = 1; k <= last; k++) if (t >= anim.labels[`t${k}`] + 0.5) i = k
              setActive((prev) => (prev === i ? prev : i))
            },
          },
        })

        tl.addLabel('s0').to(media[0], { scale: 1, duration: 1 }, 0)
        for (let i = 1; i <= last; i++) {
          tl.addLabel(`t${i}`)
            .to(texts[i - 1], { autoAlpha: 0, yPercent: -40, duration: 0.6 }, `t${i}`)
            .to(chips[i - 1], { autoAlpha: 0, y: -40, scale: 0.96, duration: 0.5 }, `t${i}`)
            .to(media[i - 1], { scale: 0.92, yPercent: -6, duration: 1 }, `t${i}`)
            .to(imgs[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power3.inOut' }, `t${i}`)
            .to(media[i], { scale: 1, duration: 1.2, ease: 'power2.out' }, `t${i}`)
            .to(texts[i], { autoAlpha: 1, yPercent: 0, duration: 0.7, ease: 'power3.out' }, `t${i}+=0.4`)
            .to(chips[i], { autoAlpha: 1, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.6)' }, `t${i}+=0.6`)
            .addLabel(`s${i}`)
        }
        tl.to({}, { duration: 0.4 }) // short hold on the final step before unpinning
        // Progress bar tracks the whole timeline
        tl.fromTo(q('.story-progress-fill'), { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: tl.duration() }, 0)
        // Parallax on the giant outline number
        tl.fromTo(q('.story-bignum'), { yPercent: 20 }, { yPercent: -20, ease: 'none', duration: tl.duration() }, 0)

        tlRef.current = tl
        return () => { tlRef.current = null }
      })

      // ---------- Mobile: sticky cards that lap over each other ----------
      mm.add('(max-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
        const cards = gsap.utils.toArray<HTMLElement>(el.querySelectorAll('.story-text'))
        gsap.from(el.querySelectorAll('.story-intro > *'), {
          y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 80%' },
        })
        cards.forEach((card, i) => {
          // content rises in as the card arrives
          gsap.from(card.querySelectorAll('.story-count, .story-title, p, .story-chip-m'), {
            y: 30, autoAlpha: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out',
            scrollTrigger: { trigger: card, start: 'top 75%' },
          })
          gsap.fromTo(card.querySelector('.story-text-img > img, .story-text-img > .img-fallback'), { scale: 1.2 }, {
            scale: 1, ease: 'none',
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'top 20%', scrub: true },
          })
          // previous card sinks back as the next one laps over it
          const next = cards[i + 1]
          if (!next) return
          gsap.to(card, {
            scale: 0.96, ease: 'none',
            scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 30%', scrub: true },
          })
        })
      })

      // ---------- Reduced motion: simple reveal per card ----------
      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.utils.toArray<HTMLElement>(el.querySelectorAll('.story-text')).forEach((card) => {
          gsap.from(card, { autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: card, start: 'top 85%' } })
        })
      })
    }, el)

    // Remote images change layout height — recalc trigger positions once loaded
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    return () => { window.removeEventListener('load', refresh); ctx.revert() }
  }, [])

  const goTo = (i: number) => {
    const st = tlRef.current?.scrollTrigger
    if (!st || !tlRef.current) return
    window.scrollTo({ top: st.labelToScroll(`s${i}`), behavior: 'smooth' })
  }

  return (
    <section className="story" id="how" ref={root}>
      <div className="container story-grid">
        <div className="story-left">
          <div className="story-intro">
            <span className="eyebrow">Simple ordering</span>
            <h2 className="display">How It Works</h2>
            <Stars />
          </div>

          <div className="story-progress" role="tablist" aria-label="Ordering steps">
            <div className="story-progress-track"><span className="story-progress-fill" /></div>
            {STEPS.map((s, i) => (
              <button key={s.n} role="tab" aria-selected={active === i} className={`story-node ${i <= active ? 'done' : ''} ${active === i ? 'current' : ''}`} onClick={() => goTo(i)}>
                <span className="story-node-dot" />
                <span className="story-node-label">{s.label}</span>
              </button>
            ))}
          </div>

          <div className="story-texts">
            {STEPS.map((s) => (
              <article key={s.n} className="story-text">
                <div className="story-text-img"><Img src={s.img} alt="" /><div className="story-chip-m">{s.chip}</div></div>
                <span className="story-count">{s.n} <em>/ 0{STEPS.length}</em></span>
                <h3 className="story-title">{s.title}</h3>
                <p className="muted">{s.text}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="story-right">
          <div className="story-bignum" aria-hidden>
            {STEPS.map((s, i) => <span key={s.n} className={active === i ? 'on' : ''}>{s.n}</span>)}
          </div>
          <div className="story-frame">
            {STEPS.map((s) => (
              <div key={s.n} className="story-img"><Img src={s.img} alt={s.title} /></div>
            ))}
            <div className="story-frame-shade" />
            {STEPS.map((s) => <div key={s.n} className="story-chip">{s.chip}</div>)}
            <span className="story-corner tl" /><span className="story-corner br" />
          </div>
        </div>
      </div>
    </section>
  )
}
