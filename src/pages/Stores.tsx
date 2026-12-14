import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useApp, go, useRoute } from '../state'
import { IMG } from '../data'
import type { Store } from '../data'
import { Empty, Img, PageHero } from '../components/ui'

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
    go(`/store/${id}/shop${next === 'shop' && category ? `?cat=${encodeURIComponent(category)}` : ''}`)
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
