import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp, useRoute, go } from '../state'
import { CATEGORIES, IMG, fetchBcPrice, kg, money, uid } from '../data'
import type { Product, Store } from '../data'
import { Empty, Img } from '../components/ui'

export function ProductCard({ product: p, storeId }: { product: Product; storeId: string }) {
  const href = `#/store/${storeId}/product/${p.id}`
  const min = p.weights[0], max = p.weights[p.weights.length - 1]
  return (
    <a href={href} className="product-card">
      <div className="product-card-img">
        <Img src={p.image} alt={p.name} />
        {p.tag && <span className="product-tag">{p.tag}</span>}
        <span className="product-pack">{min === max ? kg(min) : `${kg(min)} – ${kg(max)}`}</span>
      </div>
      <div className="product-card-body">
        <h3>{p.name}</h3>
        <p className="product-sub">{p.cuts.slice(0, 2).join(' · ')}{p.cuts.length > 2 ? ` +${p.cuts.length - 2} more` : ''}</p>
        <div className="product-price">
          <strong>{money(p.pricePerKg)}</strong><span>/ kg</span>
        </div>
        <p className="product-unit"><b>{money(p.pricePerKg / 10)}</b> per 100g · from {money(p.pricePerKg * min)}</p>
        <span className="product-cta">+ Select options</span>
      </div>
    </a>
  )
}

/** Horizontal product carousel with arrow controls (scroll-snap, no extra library). */
export function ProductRail({ title, text, link, linkLabel, products, storeId }: {
  title: string; text?: string; link: string; linkLabel: string; products: Product[]; storeId: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const update = () => {
    const el = track.current
    if (!el) return
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }
  useEffect(update, [products.length])
  const move = (dir: 1 | -1) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.85, behavior: 'smooth' })
  if (!products.length) return null
  return (
    <div className="rail">
      <div className="rail-head">
        <div>
          <h2 className="rail-title">{title}</h2>
          {text && <p className="muted">{text}</p>}
        </div>
        <a className="rail-link" href={link}>{linkLabel} →</a>
      </div>
      <div className="rail-wrap">
        <div className="rail-track" ref={track} onScroll={update}>
          {products.map((p) => <ProductCard key={p.id} product={p} storeId={storeId} />)}
        </div>
        {!edge.start && <button className="rail-arrow prev" onClick={() => move(-1)} aria-label="Previous products">←</button>}
        {!edge.end && <button className="rail-arrow next" onClick={() => move(1)} aria-label="Next products">→</button>}
      </div>
    </div>
  )
}

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'name'

export function Collection({ store }: { store: Store }) {
  const { db, isAvailable } = useApp()
  const { query } = useRoute()
  const cat = query.get('cat') ?? ''
  const [sort, setSort] = useState<Sort>('featured')
  const [search, setSearch] = useState('')
  const [heroSlide, setHeroSlide] = useState(0)
  const storefrontSlides = [
    { image: IMG.rawBeef, title: 'Fresh cuts. Your way.', text: 'Choose the weight, cut and cleaning that works for your table.' },
    { image: IMG.chicken, title: 'Chicken, cleaned to order.', text: 'Whole, curry cut or boneless — prepared fresh by our butchers.' },
    { image: IMG.fish, title: 'Fresh fish, ready for dinner.', text: 'Filleted, steaked or whole, cleaned exactly how you like it.' },
  ]

  useEffect(() => {
    const timer = window.setTimeout(() => setHeroSlide((s) => (s + 1) % storefrontSlides.length), 4500)
    return () => window.clearTimeout(timer)
  }, [heroSlide, storefrontSlides.length])

  const list = useMemo(() => {
    const items = db.products
      .filter((p) => isAvailable(store.id, p.id))
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()))
    if (sort === 'price-asc') items.sort((a, b) => a.pricePerKg - b.pricePerKg)
    if (sort === 'price-desc') items.sort((a, b) => b.pricePerKg - a.pricePerKg)
    if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name))
    if (sort === 'featured') items.sort((a, b) => Number(!!b.tag) - Number(!!a.tag))
    return items
  }, [db.products, isAvailable, store.id, cat, search, sort])

  const countFor = (c: string) => db.products.filter((p) => p.category === c && isAvailable(store.id, p.id)).length
  const setCat = (c: string) => go(`/store/${store.id}/shop${c ? `?cat=${c}` : ''}`)
  // The breadcrumb identifies the selected store by its location, not the brand copy.
  const storeLabel = store.area

  return (
    <>
      <section className="collection-banner storefront-hero">
        {storefrontSlides.map((slide, i) => <Img key={slide.image} src={slide.image} alt="" className={`page-hero-bg storefront-slide ${i === heroSlide ? 'active' : ''}`} />)}
        <div className="page-hero-overlay" />
        <div className="container collection-banner-inner">
          <nav className="breadcrumb" aria-label="Breadcrumb"><a href="#/">Home</a><span className="breadcrumb-sep">/</span><a href={`#/store/${store.id}/shop`}>{storeLabel}</a><span className="breadcrumb-sep">/</span><span className="breadcrumb-current">{cat || 'All products'}</span></nav>
          <div className="storefront-copy" key={heroSlide}>
            <span className="eyebrow">{store.name}</span>
            <h1 className="display-lg">{cat || storefrontSlides[heroSlide].title}</h1>
            <p className="hero-sub">{cat ? `Hand-cut to order at ${store.area}. Prices per kg from our live price list.` : storefrontSlides[heroSlide].text}</p>
          </div>
          <div className="storefront-dots" aria-label="Storefront highlights">
            {storefrontSlides.map((slide, i) => <button key={slide.title} className={i === heroSlide ? 'active' : ''} onClick={() => setHeroSlide(i)} aria-label={`Show highlight ${i + 1}`} />)}
          </div>
        </div>
      </section>

      <nav className="shop-subnav" aria-label="Shop categories">
        <div className="container shop-subnav-inner">
          <span className="shop-subnav-label">Shop by</span>
          <a className={!cat ? 'active' : ''} href={`#/store/${store.id}/shop`}>All products</a>
          {CATEGORIES.map((c) => <a key={c} className={cat === c ? 'active' : ''} href={`#/store/${store.id}/shop?cat=${c}`}>{c}</a>)}
        </div>
      </nav>

      <section className="section-tight">
        <div className="container collection">
          <aside className="filters">
            <h4>Category</h4>
            <button className={!cat ? 'active' : ''} onClick={() => setCat('')}>All products <span>{db.products.filter((p) => isAvailable(store.id, p.id)).length}</span></button>
            {CATEGORIES.map((c) => (
              <button key={c} className={cat === c ? 'active' : ''} onClick={() => setCat(c)}>{c} <span>{countFor(c)}</span></button>
            ))}
            <h4>Store</h4>
            <p className="muted small">{store.name}<br /><a className="link-underline" href="#/stores">Change store</a></p>
          </aside>

          <div>
            <div className="toolbar">
              <div className="pills hide-desktop">
                <button className={!cat ? 'active' : ''} onClick={() => setCat('')}>All</button>
                {CATEGORIES.map((c) => <button key={c} className={cat === c ? 'active' : ''} onClick={() => setCat(c)}>{c}</button>)}
              </div>
              <input className="search" placeholder="Search products…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
              <span className="muted small">{list.length} products</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort products">
                <option value="featured">Featured</option>
                <option value="price-asc">Price, low to high</option>
                <option value="price-desc">Price, high to low</option>
                <option value="name">Alphabetically, A–Z</option>
              </select>
            </div>
            {list.length ? (
              <div className="product-grid">{list.map((p) => <ProductCard key={p.id} product={p} storeId={store.id} />)}</div>
            ) : (
              <Empty title="Nothing here today" text="No products in this category are available at this store right now." action={<button className="btn btn-outline" onClick={() => setCat('')}>View all products</button>} />
            )}
          </div>
        </div>
      </section>
    </>
  )
}

function OptionGroup<T extends string | number>({ label, options, value, onChange, render }: {
  label: string; options: T[]; value: T; onChange: (v: T) => void; render?: (v: T) => string
}) {
  return (
    <fieldset className="option-group">
      <legend>{label}: <strong>{render ? render(value) : String(value)}</strong></legend>
      <div className="option-pills">
        {options.map((o) => (
          <button type="button" key={String(o)} className={o === value ? 'active' : ''} onClick={() => onChange(o)}>{render ? render(o) : String(o)}</button>
        ))}
      </div>
    </fieldset>
  )
}

export function ProductPage({ store, productId }: { store: Store; productId: string }) {
  const app = useApp()
  const p = app.db.products.find((x) => x.id === productId)
  const [weight, setWeight] = useState(p?.weights[0] ?? 1)
  const [cut, setCut] = useState(p?.cuts[0] ?? '')
  const [cleaningLabel, setCleaningLabel] = useState(p?.cleaning[0]?.label ?? '')
  const [portion, setPortion] = useState(p?.portions[0] ?? '')
  const [qty, setQty] = useState(1)
  const [price, setPrice] = useState<number | null | undefined>(undefined) // undefined = loading

  useEffect(() => {
    if (!p) return
    let live = true
    // Reset the async price state before requesting the next product price.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrice(undefined)
    fetchBcPrice(p).then((v) => live && setPrice(v)).catch(() => live && setPrice(null))
    return () => { live = false }
  }, [p])

  if (!p) return <div className="container section"><Empty title="Product not found" text="This product may have been removed." action={<a className="btn btn-outline" href={`#/store/${store.id}/shop`}>Back to shop</a>} /></div>
  const available = app.isAvailable(store.id, p.id)
  const cleaning = p.cleaning.find((c) => c.label === cleaningLabel) ?? p.cleaning[0]
  const est = weight * (1 - cleaning.loss)
  const lineTotal = price ? price * weight * qty : 0

  const addToCart = () => {
    app.addToCart({
      key: uid(), productId: p.id, name: p.name, image: p.image, sku: p.sku, weight, cut,
      cleaning: cleaning.label, cleaningLoss: cleaning.loss, portion, qty,
      unitPrice: +((price ?? 0) * weight).toFixed(2), ackWeight: true, ackCleaning: true,
    })
    go('/cart')
  }

  return (
    <section className="section-tight">
      <div className="container">
        <nav className="breadcrumb dark" aria-label="Breadcrumb"><a href="#/">Home</a><span className="breadcrumb-sep">/</span><a href={`#/store/${store.id}/shop`}>{store.area}</a><span className="breadcrumb-sep">/</span><a href={`#/store/${store.id}/shop?cat=${p.category}`}>{p.category}</a><span className="breadcrumb-sep">/</span><span className="breadcrumb-current">{p.name}</span></nav>
        <div className="pdp">
          <div className="pdp-media">
            <Img src={p.image} alt={p.name} />
            {p.tag && <span className="product-tag">{p.tag}</span>}
          </div>
          <div className="pdp-info">
            <span className="eyebrow">{p.category} · SKU {p.sku}</span>
            <h1 className="display">{p.name}</h1>
            <div className="pdp-price">
              {price === undefined ? <span className="skeleton">Fetching live price…</span>
                : price === null ? <span className="error">Price currently unavailable</span>
                : <><span className="price-lg">{money(price)}</span><span className="muted"> / kg</span></>}
              <span className="bc-badge" title="Live price retrieved from Microsoft Dynamics 365 Business Central">● Live price</span>
            </div>
            <p className="muted lead">{p.description}</p>

            {!available && <div className="notice notice-warn">This product is currently unavailable at {store.area}.</div>}

            <OptionGroup label="Weight" options={p.weights} value={weight} onChange={setWeight} render={kg} />
            <OptionGroup label="Cut" options={p.cuts} value={cut} onChange={setCut} />
            <OptionGroup label="Cleaning" options={p.cleaning.map((c) => c.label)} value={cleaningLabel} onChange={setCleaningLabel} />
            <OptionGroup label="Portion" options={p.portions} value={portion} onChange={setPortion} />

            <div className="weight-summary">
              <div><span>Ordered weight</span><strong>{kg(weight)}{qty > 1 ? ` × ${qty}` : ''}</strong></div>
              <div><span>Est. weight after cleaning</span><strong>≈ {kg(+(est * qty).toFixed(2))}</strong></div>
              <div><span>Estimated total</span><strong className="gold">{price ? money(lineTotal) : '—'}</strong></div>
            </div>

            <div className="buy-row">
              <div className="qty">
                <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
                <span>{qty}</span>
                <button onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button>
              </div>
              <button className="btn btn-gold grow" disabled={!available || !price} onClick={addToCart}>Add to cart</button>
            </div>
            <ul className="pdp-notes muted small">
              <li>Pay in store at pickup — no online payment required.</li>
              <li>Final weight may vary slightly; your price is based on the ordered weight.</li>
            </ul>
          </div>
        </div>
      </div>

    </section>
  )
}
