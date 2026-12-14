import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/** Groups whose direct children rise in one after another (headings, intros, copy). */
const TEXT_GROUPS = [
  '.section-head',
  '.page-hero-inner',
  '.storefront-copy',
  '.split > div:first-child',
  '.dash-head',
  '.pdp-info',
  '.cta-inner',
  '.confirm-hero',
  '.auth-box',
  '.auth-media-copy',
].join(',')

/** Repeated items that fade up in staggered batches as they enter the viewport. */
const BATCH_ITEMS = [
  '.product-card',
  '.shop-card',
  '.cat-card',
  '.store-card',
  '.order-row',
  '.ocard',
  '.kpi',
  '.panel',
  '.window-chip',
  '.info-strip-inner > div',
  '.mosaic-card',
  '.empty',
  '.toolbar',
  '.filters',
  '.page-title',
  '.tabs',
  '.footer-grid > div',
  '.footer-bottom',
].join(',')

/** Large images revealed with a clip-path wipe + inner zoom-out. */
const IMAGE_REVEALS = ['.split-media', '.mosaic-big', '.mosaic-img', '.pdp-media', '.shop-card-img'].join(',')

/** Background images with gentle scroll parallax. */
const PARALLAX = ['.page-hero-bg', '.cta-bg'].join(',')

export default function ScrollFx({ routeKey }: { routeKey: string }) {
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      // Top scroll-progress bar runs for everyone (it's informative, not decorative motion)
      gsap.fromTo('.scroll-progress', { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 1) Text groups — children rise in sequence
        gsap.utils.toArray<HTMLElement>(TEXT_GROUPS).forEach((group) => {
          if (group.closest('.story, .owner-dash, .onb, .get-started')) return // these screens run their own timelines
          const kids = Array.from(group.children) as HTMLElement[]
          if (!kids.length) return
          gsap.from(kids, {
            y: 34, autoAlpha: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09,
            scrollTrigger: { trigger: group, start: 'top 88%', once: true },
          })
        })

        // Breadcrumbs arrive as a refined, left-to-right sequence.
        gsap.utils.toArray<HTMLElement>('.breadcrumb').forEach((breadcrumb) => {
          gsap.from(breadcrumb.children, {
            x: -14, autoAlpha: 0, duration: 0.55, ease: 'power2.out', stagger: 0.07,
            clearProps: 'transform,opacity,visibility',
          })
        })

        // 2) Cards & blocks — batched stagger
        const items = gsap.utils.toArray<HTMLElement>(BATCH_ITEMS).filter((el) => !el.closest('.story, .modal, .owner-dash, .onb, .get-started'))
        if (items.length) {
          gsap.set(items, { autoAlpha: 0, y: 46 })
          ScrollTrigger.batch(items, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => gsap.to(batch, {
              autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.08, overwrite: true,
              clearProps: 'transform,opacity,visibility',
            }),
          })
        }

        // 3) Image wipes
        gsap.utils.toArray<HTMLElement>(IMAGE_REVEALS).forEach((wrap) => {
          const media = wrap.querySelector('img, .img-fallback')
          const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: 'top 85%', once: true } })
          tl.fromTo(wrap, { clipPath: 'inset(18% 0% 18% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'expo.out', clearProps: 'clipPath' })
          if (media) tl.fromTo(media, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: 'expo.out', clearProps: 'transform' }, 0)
        })

        // 4) Background parallax on banners and CTA
        gsap.utils.toArray<HTMLElement>(PARALLAX).forEach((bg) => {
          const section = bg.parentElement
          if (!section) return
          gsap.fromTo(bg, { yPercent: -8, scale: 1.12 }, {
            yPercent: 8, scale: 1.12, ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
          })
        })

        // 5) Home hero — copy drifts up and fades as you scroll away
        const hero = document.querySelector('.hero')
        if (hero) {
          gsap.to('.hero-inner', {
            yPercent: 35, autoAlpha: 0.15, ease: 'none',
            scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
          })
          gsap.from('.hero-actions, .hero-dots', { y: 24, autoAlpha: 0, duration: 1, delay: 0.4, ease: 'power3.out', stagger: 0.15 })
        }
      })
    })

    // Recalculate once remote images have loaded and changed layout
    const imgs = Array.from(document.images).filter((i) => !i.complete)
    let pending = imgs.length
    const done = () => { if (--pending <= 0) ScrollTrigger.refresh() }
    imgs.forEach((i) => { i.addEventListener('load', done, { once: true }); i.addEventListener('error', done, { once: true }) })
    const t = setTimeout(() => ScrollTrigger.refresh(), 600)

    return () => {
      clearTimeout(t)
      imgs.forEach((i) => { i.removeEventListener('load', done); i.removeEventListener('error', done) })
      ctx.revert()
    }
  }, [routeKey])

  return <div className="scroll-progress" aria-hidden />
}
