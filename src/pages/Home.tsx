import { useApp } from '../state'
import { HOME_CATEGORY_CARDS, IMG, PICKUP_WINDOWS } from '../data'
import { Img, SectionHead, Stars } from '../components/ui'
import HowItWorks from '../components/HowItWorks'
import OurFarm from '../components/OurFarm'

import { useEffect, useState } from 'react'
import type { MouseEvent } from 'react'

import heroImg1 from '../assets/hero-carouselimg/Gemini_Generated_Image_xbrbr1xbrbr1xbrb.png'
import heroImg2 from '../assets/hero-carouselimg/Gemini_Generated_Image_xbrbr1xbrbr1xbrb (1).png'
import heroImg3 from '../assets/hero-carouselimg/Gemini_Generated_Image_xbrbr1xbrbr1xbrb (2).png'
import heroImg4 from '../assets/hero-carouselimg/Gemini_Generated_Image_xbrbr1xbrbr1xbrb (3).png'
import heroImg5 from '../assets/hero-carouselimg/Gemini_Generated_Image_xbrbr1xbrbr1xbrb (4).png'

const SLIDE_MS = 3000

const SLIDES = [
  { img: heroImg1, alt: 'Fresh hand-cut halal meat', title: ['Fresh Cut.', 'Your Way.'], sub: 'Hand-cut halal meat · Prepared to order · Same-day pickup' },
  { img: heroImg2, alt: 'Premium halal beef', title: ['Premium', 'Halal Beef'], sub: 'Steaks, boneless cubes & mince · Cut fresh at the counter' },
  { img: heroImg3, alt: 'Fresh halal goat and lamb', title: ['Tender', 'Goat & Lamb'], sub: 'Chops, curry cut & bone-in · Cut fresh at the counter' },
  { img: heroImg4, alt: 'Fresh halal chicken', title: ['Farm-Fresh', 'Chicken'], sub: 'Whole, curry cut or boneless · Cleaned the way you like' },
  { img: heroImg5, alt: 'Butcher preparing fresh halal meat', title: ['Hand-Cut', 'By Our Butchers'], sub: 'Prepared to order · Wrapped fresh for same-day pickup' },
]

const jump = (id: string) => (e: MouseEvent) => {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}

export default function Home() {
  const { selectedStore, db } = useApp()
  const [slide, setSlide] = useState(0)

  // Auto-advance every 3s; restarting the timer whenever the slide changes keeps manual clicks in sync.
  useEffect(() => {
    const t = setTimeout(() => setSlide((s) => (s + 1) % SLIDES.length), SLIDE_MS)
    return () => clearTimeout(t)
  }, [slide])
  const shopHref = selectedStore ? `#/store/${selectedStore.id}/shop` : '#/stores?next=shop'
  const catHref = (c: string) => (selectedStore ? `#/store/${selectedStore.id}/shop?cat=${c}` : `#/stores?next=shop&cat=${encodeURIComponent(c)}`)

  return (
    <>
      {/* HERO */}
      <section className="hero">
        {SLIDES.map((s, i) => (
          <div key={s.img} className={`hero-slide ${i === slide ? 'active' : ''}`} aria-hidden={i !== slide}>
            <Img src={s.img} alt={s.alt} className="hero-bg" />
          </div>
        ))}
        <div className="hero-overlay" />
        <div className="hero-inner">
          <div key={slide} className="hero-copy">
            <h1 className="display-xl">{SLIDES[slide].title[0]}<br />{SLIDES[slide].title[1]}</h1>
            <Stars />
            <p className="hero-sub">{SLIDES[slide].sub}</p>
          </div>
          <div className="hero-actions">
            <a className="btn btn-outline" href={shopHref}>{selectedStore ? 'Shop now' : 'Choose your store'}</a>
            <a className="btn btn-ghost" href="#/" onClick={jump('how')}>How it works</a>
          </div>
        </div>
        <div className="hero-dots" role="tablist" aria-label="Hero slides">
          {SLIDES.map((s, i) => (
            <button key={s.img} role="tab" aria-selected={i === slide} aria-label={`Slide ${i + 1}: ${s.alt}`} className={i === slide ? 'active' : ''} onClick={() => setSlide(i)}>
              {i === slide && <span key={slide} />}
            </button>
          ))}
        </div>
      </section>

      {/* SHOP */}
      <section className="section section-alt home-shop">
        <div className="container">
          <SectionHead eyebrow="Find us" title="Our Stores" center />
          <div className="shop-card-grid">
            {db.stores.filter((s) => s.active).slice(0, 5).map((store) => (
              <a key={store.id} className="shop-card" href={`#/store/${store.id}/shop`}>
                <div className="shop-card-img"><Img src={store.image} alt={store.name} /></div>
                <div className="shop-card-body">
                  <div className="shop-card-rating" aria-label={`${store.rating ?? 4.8} out of 5 stars`}>
                    <span className="shop-card-stars">★★★★★</span>
                    <span>{(store.rating ?? 4.8).toFixed(1)}</span>
                  </div>
                  <h3 className="display-sm">{store.area}</h3>
                  <p className="shop-card-location">⌖ {store.address}</p>
                  <p className="muted">{store.description ?? 'Fresh hand-cut halal meat prepared to your preference and ready for same-day pickup.'}</p>
                  <span className="shop-card-cta">Shop this store <span>→</span></span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="section home-categories">
        <div className="container">
          <SectionHead eyebrow="The counter" title="Shop by Category" center />
          <div className="cat-cards">
            {HOME_CATEGORY_CARDS.map((card) => (
              <a key={card.label} href={card.category ? catHref(card.category) : shopHref} className="cat-card">
                <div className="cat-card-img"><Img src={card.image} alt={card.label} /></div>
                <span className="cat-card-label">{card.label}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <HowItWorks />

      {/* OUR FARM */}
      <OurFarm shopHref={shopHref} />

      {/* OUR STORY */}
      <section className="section">
        <div className="container split">
          <div>
            <span className="eyebrow">Our story</span>
            <h2 className="display">A Neighbourhood<br />Halal Butcher</h2>
            <p className="muted lead">
              Iqbal Foods brings the care of a traditional butcher counter online. Choose your store,
              pick the cut, weight, cleaning and portion size you want, and our butchers prepare it fresh
              for pickup the same day — no queues, no guesswork.
            </p>
            <a className="link-underline" href="#/stores">Discover our stores</a>
          </div>
          <div className="split-media"><Img src={IMG.heritage} alt="Butcher counter" /></div>
        </div>
      </section>

      <section className="mosaic">
        <div className="mosaic-big"><Img src={IMG.steak} alt="Premium beef steak" /></div>
        <div className="mosaic-grid">
          <div className="mosaic-img"><Img src={IMG.rawBeef} alt="Fresh beef" /></div>
          <div className="mosaic-card"><h3 className="display-sm">Cut to Order</h3><p>Curry cut, boneless cubes, steaks or mince — every order is cut by hand to your exact selection.</p><a className="link-underline dark" href={shopHref}>Browse cuts</a></div>
          <div className="mosaic-card"><h3 className="display-sm">Cleaned Your Way</h3><p>Choose your trim or cleaning. We show the estimated weight after cleaning before you order.</p><a className="link-underline dark" href="#/" onClick={jump('how')}>Learn more</a></div>
          <div className="mosaic-img"><Img src={IMG.plated} alt="Prepared meat" /></div>
          <div className="mosaic-img"><Img src={IMG.spices} alt="Spices" /></div>
          <div className="mosaic-card"><h3 className="display-sm">Ready When You Are</h3><p>Pick a two-hour pickup window. We'll text you when your order is being prepared and when it's ready.</p><a className="link-underline dark" href="#/" onClick={jump('pickup')}>Pickup times</a></div>
        </div>
      </section>

      {/* PICKUP */}
      <section className="section" id="pickup">
        <div className="container">
          <SectionHead eyebrow="Same-day pickup" title="Pickup Windows" text="Choose any upcoming window when you check out. Windows that have started or passed are closed for new orders." center />
          <div className="windows">
            {PICKUP_WINDOWS.map((w) => <div key={w.label} className="window-chip">{w.label}</div>)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta">
        <Img src={IMG.skewers} alt="" className="cta-bg" />
        <div className="hero-overlay" />
        <div className="cta-inner">
          <h2 className="display-lg">Skip the Queue</h2>
          <Stars />
          <p className="hero-sub">Order ahead and collect fresh from the counter.</p>
          <a className="btn btn-gold" href={shopHref}>Start your order</a>
        </div>
      </section>
    </>
  )
}
