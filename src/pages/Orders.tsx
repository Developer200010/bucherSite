import { useState } from 'react'
import { useApp, useRoute, go } from '../state'
import { PICKUP_WINDOWS, isWindowAvailable, kg, money } from '../data'
import type { CartItem, Order } from '../data'
import { Empty, Img, Modal, StatusBadge } from '../components/ui'

function ItemLine({ item, editable }: { item: CartItem; editable?: boolean }) {
  const { setQty, removeFromCart } = useApp()
  return (
    <div className="line">
      <div className="line-img"><Img src={item.image} alt={item.name} /></div>
      <div className="line-info">
        <h4>{item.name}</h4>
        <p className="muted small">{kg(item.weight)} · {item.cut} · {item.cleaning} · {item.portion}</p>
        <p className="muted small">Est. after cleaning ≈ {kg(+(item.weight * (1 - item.cleaningLoss) * item.qty).toFixed(2))} · SKU {item.sku}</p>
        {editable && (
          <div className="row gap mt-sm">
            <div className="qty qty-sm">
              <button onClick={() => setQty(item.key, item.qty - 1)} aria-label="Decrease">−</button>
              <span>{item.qty}</span>
              <button onClick={() => setQty(item.key, item.qty + 1)} aria-label="Increase">+</button>
            </div>
            <button className="text-btn" onClick={() => removeFromCart(item.key)}>Remove</button>
          </div>
        )}
      </div>
      <div className="line-price">
        <strong>{money(item.unitPrice * item.qty)}</strong>
        {!editable && item.qty > 1 && <span className="muted small">× {item.qty}</span>}
      </div>
    </div>
  )
}

const cartTotal = (items: CartItem[]) => items.reduce((s, c) => s + c.unitPrice * c.qty, 0)

export function Cart() {
  const { db, selectedStore, user, guestLogin } = useApp()
  if (!db.cart.length) {
    return <div className="container section"><Empty title="Your cart is empty" text="Choose your cuts from the counter and they'll appear here." action={<a className="btn btn-gold" href={selectedStore ? `#/store/${selectedStore.id}/shop` : '#/stores'}>Start shopping</a>} /></div>
  }
  const total = cartTotal(db.cart)
  return (
    <section className="section-tight">
      <div className="container">
        <h1 className="display page-title">Your Cart</h1>
        <div className="checkout-grid">
          <div className="panel">
            {db.cart.map((c) => <ItemLine key={c.key} item={c} editable />)}
            <a className="link-underline mt" href={`#/store/${selectedStore?.id}/shop`}>Continue shopping</a>
          </div>
          <aside className="panel summary">
            <h3 className="display-sm">Order summary</h3>
            <div className="sum-row"><span>Store</span><div className="store-summary-value"><strong>{selectedStore?.name}</strong><small>{selectedStore?.area}</small></div></div>
            <div className="sum-row"><span>Items</span><strong>{db.cart.reduce((s, c) => s + c.qty, 0)}</strong></div>
            <div className="sum-row total"><span>Estimated total</span><strong>{money(total)}</strong></div>
            <p className="muted small">Pay in store at pickup. Prices are locked in when you place your order.</p>
            <button className="btn btn-gold btn-block" onClick={() => go(user ? '/checkout' : '/login?next=/checkout')}>
              {user ? 'Proceed to checkout' : 'Sign in to checkout'}
            </button>
            {!user && (
              <button className="btn btn-ghost btn-block" onClick={() => { guestLogin(); go('/checkout') }}>Checkout as guest (demo)</button>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

export function Checkout() {
  const app = useApp()
  const { db, selectedStore, user } = app
  const firstOpen = PICKUP_WINDOWS.findIndex((_, i) => isWindowAvailable(i))
  const [win, setWin] = useState(firstOpen)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  if (!user) { go('/login?next=/checkout'); return null }
  if (!db.cart.length || !selectedStore) { go('/cart'); return null }

  const place = () => {
    setError('')
    if (win < 0 || !isWindowAvailable(win)) return setError('Please choose an upcoming pickup window.')
    const res = app.placeOrder(win, notes.trim())
    if (!res.ok) return setError(res.error)
    go(`/order/${res.order.id}?new=1`)
  }

  return (
    <section className="section-tight">
      <div className="container">
        <h1 className="display page-title">Checkout</h1>
        {selectedStore.paused && <div className="notice notice-warn">{selectedStore.name} has temporarily paused new orders. Please try again shortly.</div>}
        <div className="checkout-grid">
          <div>
            <div className="panel">
              <h3 className="display-sm">1. Pickup details</h3>
              <div className="sum-row"><span>Store</span><div className="store-summary-value"><strong>{selectedStore.name}</strong><small>{selectedStore.area}</small></div></div>
              <div className="sum-row"><span>Customer</span><strong>{user.name || user.phone}</strong></div>
              <div className="sum-row"><span>Phone</span><strong>{user.phone}</strong></div>
            </div>
            <div className="panel">
              <h3 className="display-sm">2. Choose a pickup window — today</h3>
              {firstOpen < 0 && <div className="notice notice-warn">All pickup windows for today have closed. Please order again tomorrow from 10 AM.</div>}
              <div className="window-grid">
                {PICKUP_WINDOWS.map((w, i) => {
                  const ok = isWindowAvailable(i)
                  return (
                    <button key={w.label} type="button" disabled={!ok} className={`window-opt ${win === i ? 'active' : ''}`} onClick={() => setWin(i)}>
                      <strong>{w.label}</strong>
                      <span>{ok ? 'Available' : 'Closed'}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="panel">
              <h3 className="display-sm">3. Notes for the butcher <span className="muted small">(optional)</span></h3>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. please pack chicken and beef separately" />
            </div>
          </div>
          <aside className="panel summary">
            <h3 className="display-sm">Review order</h3>
            {db.cart.map((c) => <ItemLine key={c.key} item={c} />)}
            <div className="sum-row total"><span>Total (pay at pickup)</span><strong>{money(cartTotal(db.cart))}</strong></div>
            {error && <p className="error">{error}</p>}
            <button className="btn btn-gold btn-block" disabled={firstOpen < 0} onClick={place}>Place order</button>
            <p className="muted small">By placing your order you confirm the weight and cleaning acknowledgements made for each item.</p>
          </aside>
        </div>
      </div>
    </section>
  )
}

const FLOW = ['New', 'Assigned', 'In Process', 'Ready for Pickup', 'Complete'] as const

function Tracker({ order }: { order: Order }) {
  const idx = FLOW.indexOf(order.status as (typeof FLOW)[number])
  const special = idx < 0
  return (
    <div className="tracker">
      {FLOW.map((s, i) => (
        <div key={s} className={`tracker-step ${!special && i <= idx ? 'done' : ''} ${!special && i === idx ? 'current' : ''}`}>
          <span className="dot" />
          <span>{s}</span>
        </div>
      ))}
      {special && <div className="tracker-special"><StatusBadge status={order.status} /></div>}
    </div>
  )
}

export function OrderDetail({ id }: { id: string }) {
  const app = useApp()
  const { query } = useRoute()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const o = app.db.orders.find((x) => x.id === id)
  if (!o || (app.user?.role === 'customer' && o.customerId !== app.user.id)) {
    return <div className="container section"><Empty title="Order not found" text="We couldn't find this order." action={<a className="btn btn-outline" href="#/orders">My orders</a>} /></div>
  }
  const store = app.db.stores.find((s) => s.id === o.storeId)
  const direct = o.status === 'New' || o.status === 'Assigned'
  const needsApproval = (o.status === 'In Process' || o.status === 'Ready for Pickup') && o.cancelRequest !== 'pending'

  return (
    <section className="section-tight">
      <div className="container narrow">
        {query.get('new') && (
          <div className="confirm-hero">
            <span className="confirm-icon">✓</span>
            <h1 className="display">Order Confirmed</h1>
            <p className="muted">We've sent a confirmation SMS to {o.phone}. We'll text you again when your order is being prepared and when it's ready.</p>
          </div>
        )}
        <div className="panel">
          <div className="row-between wrap">
            <div>
              <span className="eyebrow">Order reference</span>
              <h2 className="display-sm">{o.ref}</h2>
            </div>
            <StatusBadge status={o.status} />
          </div>
          <Tracker order={o} />
          <div className="order-meta">
            <div><span>Store</span><strong>{store?.name}</strong><small className="muted">{store?.address}</small></div>
            <div><span>Pickup</span><strong>Today, {PICKUP_WINDOWS[o.pickupWindow].label}</strong><small className="muted">{o.pickupDate}</small></div>
            <div><span>Payment</span><strong>Pay in store</strong><small className="muted">{money(o.total)}</small></div>
          </div>
          {o.cancelRequest === 'pending' && <div className="notice notice-info">Your cancellation request is awaiting store approval.</div>}
          {o.cancelRequest === 'rejected' && <div className="notice notice-warn">Your cancellation request was not approved because preparation was already underway.</div>}
        </div>

        <div className="panel">
          <h3 className="display-sm">Items</h3>
          {o.items.map((c) => <ItemLine key={c.key} item={c} />)}
          <div className="sum-row total"><span>Total (accepted prices)</span><strong>{money(o.total)}</strong></div>
          {o.notes && <p className="muted small">Notes: {o.notes}</p>}
        </div>

        <div className="panel">
          <h3 className="display-sm">Order history</h3>
          <ul className="timeline">
            {[...o.history].reverse().map((h, i) => <li key={i}><strong>{h.status}</strong><span className="muted small">{new Date(h.at).toLocaleString()}</span></li>)}
          </ul>
        </div>

        <div className="row gap wrap">
          <a className="btn btn-outline" href="#/orders">All my orders</a>
          {(direct || needsApproval) && (
            <button className="btn btn-danger" onClick={() => setConfirmCancel(true)}>{direct ? 'Cancel order' : 'Request cancellation'}</button>
          )}
        </div>
      </div>

      {confirmCancel && (
        <Modal title={direct ? 'Cancel this order?' : 'Request cancellation?'} onClose={() => setConfirmCancel(false)}>
          <p className="muted">
            {direct
              ? `Order ${o.ref} hasn't started preparation yet, so it will be cancelled straight away.`
              : `Our butchers have already started on ${o.ref}. Your request will be sent to the store coordinator for approval.`}
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirmCancel(false)}>Keep order</button>
            <button className="btn btn-danger" onClick={() => { app.requestCancel(o); setConfirmCancel(false) }}>{direct ? 'Yes, cancel' : 'Send request'}</button>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function MyOrders() {
  const { db, user } = useApp()
  const [tab, setTab] = useState<'current' | 'past'>('current')
  if (!user) { go('/login?next=/orders'); return null }
  const mine = db.orders.filter((o) => o.customerId === user.id)
  const done = (o: Order) => ['Complete', 'Cancelled', 'Missed Pickup'].includes(o.status)
  const list = mine.filter((o) => (tab === 'past' ? done(o) : !done(o)))
  return (
    <section className="section-tight">
      <div className="container narrow">
        <h1 className="display page-title">My Orders</h1>
        <p className="muted">Signed in as {user.name || user.phone}</p>
        <div className="tabs">
          <button className={tab === 'current' ? 'active' : ''} onClick={() => setTab('current')}>Current</button>
          <button className={tab === 'past' ? 'active' : ''} onClick={() => setTab('past')}>Past orders</button>
        </div>
        {list.length ? list.map((o) => (
          <a key={o.id} href={`#/order/${o.id}`} className="order-row">
            <div>
              <strong>{o.ref}</strong>
              <span className="muted small">{db.stores.find((s) => s.id === o.storeId)?.area} · {o.pickupDate} · {PICKUP_WINDOWS[o.pickupWindow].label}</span>
              <span className="muted small">{o.items.map((i) => i.name).join(', ')}</span>
            </div>
            <div className="order-row-right">
              <StatusBadge status={o.status} />
              <strong>{money(o.total)}</strong>
            </div>
          </a>
        )) : <Empty title={tab === 'current' ? 'No active orders' : 'No past orders yet'} text="Your orders will appear here." action={<a className="btn btn-gold" href="#/stores">Start an order</a>} />}
      </div>
    </section>
  )
}
