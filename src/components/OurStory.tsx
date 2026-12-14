import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import s1 from '../assets/our-story/story-1.webp'
import s2 from '../assets/our-story/story-2.webp'
import s3 from '../assets/our-story/story-3.webp'
import s4 from '../assets/our-story/story-4.webp'
import s5 from '../assets/our-story/story-5.webp'
import { Img } from './ui'

gsap.registerPlugin(ScrollTrigger)

const AUTO_MS = 3000

interface Chapter { label: string; text: string; img: string; alt: string }

const CHAPTERS: Chapter[] = [
  { label: 'The neighbourhood counter', img: s1, alt: 'Smiling butcher behind a full halal meat display counter',
    text: 'A real butcher, a real counter and a face you know. That is what every Iqbal Foods store brings to your street.' },
  { label: 'Cut by hand', img: s2, alt: 'Butcher cutting meat cubes on a wooden block next to a scale',
    text: 'Every order is cut on the block, to the size and weight you ask for.' },
  { label: 'Fresh at the counter', img: s3, alt: 'Lamb chops, steaks and chicken breast on slate boards',
    text: 'Beef, goat, lamb and chicken, kept fresh and halal, laid out for you to choose.' },
  { label: 'Prepared to order', img: s4, alt: 'Beef cubes, goat curry cut and chicken drumsticks on butcher paper',
    text: 'Curry cuts, cubes and cleaned chicken, weighed and wrapped exactly the way you chose.' },
  { label: 'Ready when you are', img: s5, alt: 'Butcher handing a wrapped order across the counter to a customer',
    text: 'Wrapped fresh and handed over at the counter in your pickup window. No queues, no guesswork.' },
]

const N = CHAPTERS.length

// resting pose of a card by its distance from the front of the deck
const pose = (k: number) => {
  if (k === 0) return { x: 0, y: 0, rotate: 0, scale: 1, autoAlpha: 1, zIndex: 10 }
  if (k === 1) return { x: 26, y: -14, rotate: 4, scale: 0.94, autoAlpha: 1, zIndex: 9 }
  if (k === 2) return { x: -22, y: -26, rotate: -4, scale: 0.88, autoAlpha: 1, zIndex: 8 }
  return { x: 0, y: -34, rotate: 0, scale: 0.82, autoAlpha: 0, zIndex: 1 }
}

export default function OurStory() {
  const root = useRef<HTMLElement>(null)
  const cards = useRef<HTMLElement[]>([])
  const prev = useRef(0)
  const ready = useRef(false)
  const [active, setActive] = useState(0)
  const [inView, setInView] = useState(false)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)

  // intro reveal + initial deck layout
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setReduced(reduce)
    const ctx = gsap.context(() => {
      cards.current.forEach((c, i) => gsap.set(c, pose((i - 0 + N) % N)))
      ready.current = true
      if (reduce) return
      gsap.from('.ostory-copy > *', {
        y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 75%' },
      })
      gsap.from('.ostory-deck', {
        x: 80, autoAlpha: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 75%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  // animate the deck and the caption whenever the chapter changes
  useLayoutEffect(() => {
    const el = root.current
    if (!el || !ready.current) return
    const from = prev.current
    prev.current = active
    const ctx = gsap.context(() => {
      const dur = reduced ? 0 : 1
      cards.current.forEach((c, i) => {
        const k = (i - active + N) % N
        gsap.killTweensOf(c)
        if (i === from && from !== active) {
          // the old front card flies off, then slips to the back of the deck
          gsap.timeline()
            .set(c, { zIndex: 11 })
            .to(c, { x: 120, y: 30, rotate: 14, autoAlpha: 0, duration: 0.7 * dur, ease: 'power3.in' })
            .set(c, pose(k))
        } else {
          gsap.to(c, { ...pose(k), duration: 0.9 * dur, ease: 'power3.out', delay: i === active ? 0.25 * dur : 0 })
        }
      })
      // slow settle on the new front photo
      const img = cards.current[active]?.querySelector('img, .img-fallback')
      if (img && !reduced) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 2.4, ease: 'power2.out' })

      if (!reduced) {
        // caption: label and sentence rise out of a mask, number counts over
        gsap.fromTo('.ostory-label', { yPercent: 110 }, { yPercent: 0, duration: 0.8, ease: 'power3.out' })
        gsap.fromTo('.ostory-text', { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, delay: 0.12, ease: 'power3.out' })
        gsap.fromTo('.ostory-num', { y: -16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' })
      }
    }, el)
    return () => ctx.revert()
  }, [active, reduced])

  // pause the timer while the section is off screen
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // 3s auto-advance (not for reduced motion; paused on hover/focus)
  const running = inView && !paused && !reduced
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => setActive((a) => (a + 1) % N), AUTO_MS)
    return () => clearTimeout(t)
  }, [running, active])

  // progress line restarts every chapter and doubles as the visual timer
  useLayoutEffect(() => {
    const fill = root.current?.querySelector('.ostory-bar-fill')
    if (!fill) return
    gsap.killTweensOf(fill)
    gsap.set(fill, { scaleX: 0 })
    if (running) gsap.to(fill, { scaleX: 1, duration: AUTO_MS / 1000, ease: 'none' })
  }, [active, running])

  const c = CHAPTERS[active]

  return (
    <section
      className="section ostory"
      id="story"
      ref={root}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container ostory-grid">
        <div className="ostory-copy">
          <span className="eyebrow">Our story</span>
          <h2 className="display">A Neighbourhood<br />Halal Butcher</h2>

          <div className="ostory-chapter" aria-live="polite">
            <span className="ostory-num">0{active + 1}<em> / 0{N}</em></span>
            <div className="ostory-label-mask"><h3 className="ostory-label">{c.label}</h3></div>
            <p className="ostory-text muted">{c.text}</p>
          </div>

          <div className="ostory-bar"><span className="ostory-bar-fill" /></div>
          <div className="ostory-dots" role="tablist" aria-label="Our story photos">
            {CHAPTERS.map((ch, i) => (
              <button key={ch.label} role="tab" aria-selected={i === active} aria-label={ch.label} className={i === active ? 'on' : ''} onClick={() => setActive(i)} />
            ))}
          </div>

          <a className="link-underline" href="#/stores">Discover our stores</a>
        </div>

        <div className="ostory-deck">
          {CHAPTERS.map((ch, i) => (
            <figure key={ch.label} className="ostory-card" ref={(n) => { if (n) cards.current[i] = n }}>
              <Img src={ch.img} alt={ch.alt} />
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
