import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import farm1 from '../assets/farm-img/farm-1.webp'
import farm2 from '../assets/farm-img/farm-2.webp'
import farm3 from '../assets/farm-img/farm-3.webp'
import farm4 from '../assets/farm-img/farm-4.webp'
import { Img, Stars } from './ui'

gsap.registerPlugin(ScrollTrigger)

interface Slide { n: string; label: string; title: string; text: string; img: string; alt: string; pos: string }

const SLIDES: Slide[] = [
  { n: '01', label: 'Pasture', title: 'Pasture-raised', img: farm1, pos: 'p1',
    alt: 'Misty valley farm with cattle, buffalo and sheep grazing by a river',
    text: 'Cattle, buffalo, sheep and goats graze in open green fields with clean water and room to roam.' },
  { n: '02', label: 'Feed', title: 'Natural feed', img: farm4, pos: 'p4',
    alt: 'Farmers feeding fresh fodder to cattle, sheep and goats',
    text: 'Fresh grass, fodder and hay, fed by hand by the people who look after the herd every day.' },
  { n: '03', label: 'Care', title: 'Zabiha halal', img: farm3, pos: 'p3',
    alt: 'Cattle, sheep and goats resting in the barn yard at dusk',
    text: 'Looked after day and night, then prepared according to halal requirements with care for the animal at every step.' },
  { n: '04', label: 'Counter', title: 'Farm to counter', img: farm2, pos: 'p2',
    alt: 'Farmers guiding cattle, sheep and goats along a country lane',
    text: 'From the farm to our butchers to your pickup window, with fewer hands and fresher meat.' },
]

const last = SLIDES.length - 1

interface Props { shopHref: string }

export default function OurFarm({ shopHref }: Props) {
  const root = useRef<HTMLElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const [active, setActive] = useState(0)
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      // Pinned, scrubbed story: scrolling swaps the background photo and its text
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(el)
        const bgs = q('.farm-bg')
        const imgs = q('.farm-bg > *')
        const texts = q('.farm-text')

        gsap.set(bgs.slice(1), { autoAlpha: 0 })
        gsap.set(imgs, { scale: 1.12 })
        gsap.set(texts.slice(1), { autoAlpha: 0, y: 50 })

        gsap.from(q('.farm-head > *'), {
          y: 40, autoAlpha: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 70%' },
        })

        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: el,
            start: 'top top',
            end: () => `+=${window.innerHeight * SLIDES.length * 0.8}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            snap: { snapTo: 'labels', duration: { min: 0.25, max: 0.7 }, delay: 0.08, ease: 'power1.inOut' },
            onUpdate: (self) => {
              // Active slide = last transition that is at least halfway through
              const anim = self.animation as gsap.core.Timeline | undefined
              if (!anim) return
              const t = anim.time()
              let i = 0
              for (let k = 1; k <= last; k++) if (t >= anim.labels[`t${k}`] + 0.5) i = k
              setActive((prev) => (prev === i ? prev : i))
            },
          },
        })

        tl.addLabel('s0').to(imgs[0], { scale: 1, duration: 1 }, 0)
        for (let i = 1; i <= last; i++) {
          tl.addLabel(`t${i}`)
            .to(texts[i - 1], { autoAlpha: 0, y: -40, duration: 0.5 }, `t${i}`)
            .to(imgs[i - 1], { scale: 1.06, duration: 1 }, `t${i}`)
            .to(bgs[i], { autoAlpha: 1, duration: 1, ease: 'power1.inOut' }, `t${i}`)
            .to(imgs[i], { scale: 1, duration: 1.4, ease: 'power2.out' }, `t${i}`)
            .to(texts[i], { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, `t${i}+=0.4`)
            .addLabel(`s${i}`)
        }
        tl.to({}, { duration: 0.4 }) // short hold on the last slide before unpinning
        tl.fromTo(q('.farm-progress-fill'), { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: tl.duration() }, 0)

        tlRef.current = tl
        return () => { tlRef.current = null }
      })

      // Reduced motion: no pin or scrub; slides change with the buttons (CSS fades only)
      mm.add('(prefers-reduced-motion: reduce)', () => { setActive(0) })
    }, el)

    // Images change layout height once loaded, so recalc trigger positions
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    return () => { window.removeEventListener('load', refresh); ctx.revert() }
  }, [])

  const goTo = (i: number) => {
    const st = tlRef.current?.scrollTrigger
    if (st && tlRef.current) window.scrollTo({ top: st.labelToScroll(`s${i}`), behavior: 'smooth' })
    else setActive(i) // reduced motion: switch directly
  }

  return (
    <section className="farm" id="farm" ref={root}>
      <div className="farm-stage">
        {SLIDES.map((s, i) => (
          <div key={s.n} className={`farm-bg ${s.pos} ${i === active ? 'on' : ''}`}>
            <Img src={s.img} alt={s.alt} />
          </div>
        ))}
        <div className="farm-shade" />

        <div className="farm-inner container">
          <div className="farm-head">
            <span className="eyebrow">Where it begins</span>
            <h2 className="display">From Our Farm</h2>
            <Stars />
          </div>

          <div className="farm-texts">
            {SLIDES.map((s, i) => (
              <article key={s.n} className={`farm-text ${i === active ? 'on' : ''}`} aria-hidden={i !== active}>
                <span className="farm-count">{s.n} <em>/ 0{SLIDES.length}</em></span>
                <h3 className="farm-title">{s.title}</h3>
                <p>{s.text}</p>
              </article>
            ))}
          </div>

          <div className="farm-foot">
            <div className="farm-progress" role="tablist" aria-label="Farm story">
              <div className="farm-progress-track"><span className="farm-progress-fill" /></div>
              {SLIDES.map((s, i) => (
                <button key={s.n} role="tab" aria-selected={active === i} className={`farm-node ${i <= active ? 'done' : ''} ${active === i ? 'current' : ''}`} onClick={() => goTo(i)}>
                  <span className="farm-node-dot" />
                  <span className="farm-node-label">{s.label}</span>
                </button>
              ))}
            </div>
            <a className="btn btn-gold farm-cta" href={shopHref}>Shop fresh cuts</a>
          </div>
        </div>
      </div>
    </section>
  )
}
