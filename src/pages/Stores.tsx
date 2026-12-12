import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useApp, go, useRoute } from '../state'
import { CATEGORIES, CATEGORY_IMAGES, IMG, PICKUP_WINDOWS, isWindowAvailable } from '../data'
import type { Store } from '../data'
import { Empty, Img, PageHero, SectionHead } from '../components/ui'
import { ProductRail } from './Shop'
import type { Category } from '../data'

const RAIL_COPY: Record<Category, [string, string]> = {
  Beef: ['Beef worth the grill', 'Steaks, cubes and mince, hand-cut at the counter.'],
  Goat: ['Tender goat', 'Curry cut and leg, cleaned the way you like.'],
  Lamb: ['Lamb for the table', 'Chops and shoulder for roasts, pulao and the grill.'],
  Chicken: ['Everyday chicken', 'Whole, curry cut or boneless, fresh daily.'],
  Fish: ['From the water', 'Filleted, steaked or whole, scaled to order.'],
}

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`

// eslint-disable-next-line react-refresh/only-export-components
export function storeOpenNow(s: Store) {
  const h = new Date().getHours()
  return h >= s.openHour && h < s.closeHour
}

export function StoreSelect() {
  const { db, selectedStore, selectStore } = useApp()
  const { query } = useRoute()
  const next = query.get('next')
  const category = query.get('cat')
  const active = db.stores.filter((s) => s.active)
  const choose = (id: string) => {
    if (db.cart.length && selectedStore && selectedStore.id !== id && !confirm('Switching stores will empty your cart. Continue?')) return
    selectStore(id)
    go(next === 'shop' ? `/store/${id}/shop${category ? `?cat=${encodeURIComponent(category)}` : ''}` : `/store/${id}`)
  }
  return (
    <>
      <PageHero eyebrow="Step 1" title="Choose Your Store" image={IMG.heritage}>
        <p className="hero-sub">Products and pickup times are specific to each store.</p>
        <div className="store-dropdown">
          <select value={selectedStore?.id ?? ''} onChange={(e) => e.target.value && choose(e.target.value)} aria-label="Select a store">
            <option value="">Select a store…</option>
            {active.map((s) => <option key={s.id} value={s.id}>{s.name} — {s.address}</option>)}
          </select>
        </div>
      </PageHero>
      <section className="section">
        <div className="container">
          <div className="store-cards">
            {active.map((s) => (
              <button key={s.id} className={`store-card ${selectedStore?.id === s.id ? 'selected' : ''}`} onClick={() => choose(s.id)}>
                <div className="store-card-img"><Img src={s.image} alt={s.name} /></div>
                <div className="store-card-body">
                  <div className="row-between">
                    <h3 className="display-sm">{s.area}</h3>
                    {s.paused ? <span className="badge badge-warn">Paused</span> : storeOpenNow(s) ? <span className="badge badge-ok">Open now</span> : <span className="badge">Closed</span>}
                  </div>
                  <p className="muted">{s.address}</p>
                  <p className="muted small">{hourLabel(s.openHour)} – {hourLabel(s.closeHour)} · {s.phone}</p>
                  <span className="link-underline">{selectedStore?.id === s.id ? 'Selected · Continue' : 'Select store'}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

/** Ensures the URL store is the selected store; protects the cart from silent store switches. */
export function StoreGate({ storeId, children }: { storeId: string; children: (s: Store) => ReactNode }) {
  const { db, selectStore } = useApp()
  const store = db.stores.find((s) => s.id === storeId)
  const needsSwitch = !!store && db.selectedStoreId !== storeId
  const cartConflict = needsSwitch && db.cart.length > 0 && db.selectedStoreId !== null

  useEffect(() => {
    if (needsSwitch && !cartConflict && store?.active) selectStore(storeId)
  }, [needsSwitch, cartConflict, store, storeId, selectStore])

  if (!store || !store.active) {
    return <div className="container section"><Empty title="Store unavailable" text="This store is not currently accepting online orders." action={<a className="btn btn-outline" href="#/stores">Choose another store</a>} /></div>
  }
  if (cartConflict) {
    return (
      <div className="container section">
        <Empty
          title={`Switch to ${store.area}?`}
          text="Your cart has items from another store. Switching stores will empty your cart."
          action={<div className="row gap"><button className="btn btn-gold" onClick={() => selectStore(storeId)}>Switch store</button><a className="btn btn-outline" href="#/cart">Keep my cart</a></div>}
        />
      </div>
    )
  }
  return <>{children(store)}</>
}

export function StoreHome({ store }: { store: Store }) {
  const { db, isAvailable } = useApp()
  const products = db.products.filter((p) => isAvailable(store.id, p.id))
  const featured = products.filter((p) => p.tag).concat(products.filter((p) => !p.tag)).slice(0, 8)
  const nextWindow = PICKUP_WINDOWS.findIndex((_, i) => isWindowAvailable(i))

  return (
    <>
      <PageHero eyebrow="Your store" title={store.area} image={store.image}>
        <p className="hero-sub">{store.address} · {hourLabel(store.openHour)} – {hourLabel(store.closeHour)}</p>
        <div className="hero-actions">
          <a className="btn btn-outline" href={`#/store/${store.id}/shop`}>Shop all products</a>
          <a className="btn btn-ghost" href="#/stores">Change store</a>
        </div>
      </PageHero>

      {store.paused && (
        <div className="notice notice-warn container">This store has temporarily paused new orders due to high demand. You can still browse; checkout will reopen shortly.</div>
      )}

      <section className="info-strip">
        <div className="container info-strip-inner">
          <div><span className="eyebrow">Next pickup</span><strong>{nextWindow >= 0 ? `Today, ${PICKUP_WINDOWS[nextWindow].label}` : 'Tomorrow from 10 AM'}</strong></div>
          <div><span className="eyebrow">Available today</span><strong>{products.length} products</strong></div>
          <div><span className="eyebrow">Payment</span><strong>Pay in store at pickup</strong></div>
          <div><span className="eyebrow">Call the store</span><strong>{store.phone}</strong></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHead eyebrow="The counter" title="Shop by Category" center />
          <div className="cat-cards">
            {CATEGORIES.map((c) => (
              <a key={c} href={`#/store/${store.id}/shop?cat=${c}`} className="cat-card">
                <div className="cat-card-img"><Img src={CATEGORY_IMAGES[c]} alt={c} /></div>
                <span className="cat-card-label">{c}</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shelf">
        <div className="container">
          <ProductRail
            title="Butcher's Picks"
            text="Hand-selected favourites, cut fresh the day you order."
            link={`#/store/${store.id}/shop`} linkLabel="Shop all"
            products={featured} storeId={store.id}
          />
          {CATEGORIES.map((c) => (
            <ProductRail
              key={c}
              title={RAIL_COPY[c][0]}
              text={RAIL_COPY[c][1]}
              link={`#/store/${store.id}/shop?cat=${c}`} linkLabel={`All ${c.toLowerCase()}`}
              products={products.filter((p) => p.category === c)} storeId={store.id}
            />
          ))}
        </div>
      </section>
    </>
  )
}
