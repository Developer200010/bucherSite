import { useEffect, useState } from 'react'
import { useApp, go } from '../state'
import { ORDER_STATUSES, PICKUP_WINDOWS, kg, money, todayISO } from '../data'
import type { Order, OrderStatus, Store } from '../data'
import { Empty, Img, StatusBadge } from '../components/ui'

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t) }, [])
  return now
}

function overdueFlag(o: Order, now: Date): 'prep' | 'pickup' | null {
  const pastDay = o.pickupDate < todayISO()
  const hour = now.getHours() + now.getMinutes() / 60
  const w = PICKUP_WINDOWS[o.pickupWindow]
  if (['New', 'Assigned', 'In Process'].includes(o.status) && (pastDay || hour >= w.start)) return 'prep'
  if ((o.status === 'Ready for Pickup' || o.status === 'Delayed Pickup') && (pastDay || hour >= w.end)) return 'pickup'
  return null
}

function OrderCard({ o, now }: { o: Order; now: Date }) {
  const app = useApp()
  const [open, setOpen] = useState(false)
  const butchers = app.db.butchers.filter((b) => b.storeId === o.storeId)
  const flag = overdueFlag(o, now)
  const act = (s: OrderStatus) => app.setStatus(o, s)
  const closed = ['Complete', 'Cancelled', 'Missed Pickup'].includes(o.status)

  return (
    <div className={`ocard ${flag ? `ocard-${flag}` : ''}`}>
      <div className="ocard-head" onClick={() => setOpen(!open)}>
        <div>
          <strong>{o.ref}</strong>
          <span className="muted small">{o.customerName} · {o.phone}</span>
        </div>
        <div className="ocard-tags">
          {flag === 'prep' && <span className="badge badge-bad">Prep overdue</span>}
          {flag === 'pickup' && <span className="badge badge-warn">Pickup overdue</span>}
          {o.cancelRequest === 'pending' && <span className="badge badge-bad">Cancel requested</span>}
          <StatusBadge status={o.status} />
        </div>
      </div>
      <div className="ocard-meta">
        <span>⏱ {PICKUP_WINDOWS[o.pickupWindow].label}</span>
        <span>{o.items.length} item{o.items.length > 1 ? 's' : ''} · {money(o.total)}</span>
        <span>Butcher: <strong>{butchers.find((b) => b.id === o.butcherId)?.name ?? '—'}</strong></span>
      </div>

      {open && (
        <div className="ocard-items">
          {o.items.map((i) => (
            <div key={i.key} className="ocard-item">
              <Img src={i.image} alt="" />
              <div><strong>{i.qty} × {i.name}</strong><span className="muted small">{kg(i.weight)} · {i.cut} · {i.cleaning} · {i.portion}</span></div>
            </div>
          ))}
          {o.notes && <p className="muted small">Note: {o.notes}</p>}
        </div>
      )}

      {!closed && (
        <div className="ocard-actions">
          {o.cancelRequest === 'pending' ? (
            <>
              <button className="btn btn-sm btn-danger" onClick={() => app.decideCancel(o, true)}>Approve cancellation</button>
              <button className="btn btn-sm btn-ghost" onClick={() => app.decideCancel(o, false)}>Reject</button>
            </>
          ) : (
            <>
              {(o.status === 'New' || o.status === 'Assigned') && (
                <select value={o.butcherId ?? ''} onChange={(e) => e.target.value && app.assignButcher(o, e.target.value)} aria-label="Assign butcher">
                  <option value="">{o.butcherId ? 'Reassign butcher…' : 'Assign butcher…'}</option>
                  {butchers.filter((b) => b.available).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              )}
              {o.status === 'Assigned' && <button className="btn btn-sm btn-gold" onClick={() => act('In Process')}>Start preparing</button>}
              {o.status === 'In Process' && <button className="btn btn-sm btn-gold" onClick={() => act('Ready for Pickup')}>Mark ready</button>}
              {o.status === 'Ready for Pickup' && <button className="btn btn-sm btn-ghost" onClick={() => act('Delayed Pickup')}>Mark delayed</button>}
              {o.status === 'Delayed Pickup' && <button className="btn btn-sm btn-ghost" onClick={() => act('Ready for Pickup')}>Reopen for pickup</button>}
              {(o.status === 'Ready for Pickup' || o.status === 'Delayed Pickup') && (
                <>
                  <button className="btn btn-sm btn-gold" onClick={() => act('Complete')}>Mark complete</button>
                  <button className="btn btn-sm btn-ghost" disabled={o.reminderSent} onClick={() => app.sendReminder(o)}>{o.reminderSent ? 'Reminder sent' : 'Send reminder'}</button>
                </>
              )}
              {o.status === 'Delayed Pickup' && <button className="btn btn-sm btn-danger" onClick={() => act('Missed Pickup')}>Mark missed</button>}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function OrdersTab({ store }: { store: Store }) {
  const { db } = useApp()
  const now = useNow()
  const [filter, setFilter] = useState<OrderStatus | 'Active' | 'Attention'>('Active')
  const orders = db.orders.filter((o) => o.storeId === store.id)
  const active = (o: Order) => !['Complete', 'Cancelled', 'Missed Pickup'].includes(o.status)
  const attention = (o: Order) => active(o) && (!!overdueFlag(o, now) || o.cancelRequest === 'pending' || o.status === 'New')
  const list = orders
    .filter((o) => (filter === 'Active' ? active(o) : filter === 'Attention' ? attention(o) : o.status === filter))
    .sort((a, b) => a.pickupWindow - b.pickupWindow || a.createdAt - b.createdAt)

  return (
    <>
      <div className="kpis">
        {(['New', 'Assigned', 'In Process', 'Ready for Pickup'] as OrderStatus[]).map((s) => (
          <button key={s} className={`kpi ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
            <span>{s}</span><strong>{orders.filter((o) => o.status === s).length}</strong>
          </button>
        ))}
        <button className={`kpi kpi-alert ${filter === 'Attention' ? 'active' : ''}`} onClick={() => setFilter('Attention')}>
          <span>Needs attention</span><strong>{orders.filter(attention).length}</strong>
        </button>
      </div>
      <div className="pills mb">
        {(['Active', ...ORDER_STATUSES] as const).map((s) => (
          <button key={s} className={filter === s ? 'active' : ''} onClick={() => setFilter(s)}>{s}</button>
        ))}
      </div>
      {list.length ? <div className="ocards">{list.map((o) => <OrderCard key={o.id} o={o} now={now} />)}</div>
        : <Empty title="No orders" text="No orders match this filter." />}
    </>
  )
}

function ButchersTab({ store }: { store: Store }) {
  const app = useApp()
  const [name, setName] = useState('')
  const list = app.db.butchers.filter((b) => b.storeId === store.id)
  return (
    <div className="panel">
      <form className="row gap mb" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { app.addButcher(store.id, name.trim()); setName('') } }}>
        <input placeholder="Butcher name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Butcher name" />
        <button className="btn btn-gold btn-sm" type="submit">Add butcher</button>
      </form>
      <table className="table">
        <thead><tr><th>Name</th><th>Active orders</th><th>Availability</th><th /></tr></thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.id}>
              <td>{b.name}</td>
              <td>{app.db.orders.filter((o) => o.butcherId === b.id && ['Assigned', 'In Process'].includes(o.status)).length}</td>
              <td><button className={`toggle ${b.available ? 'on' : ''}`} onClick={() => app.toggleButcher(b.id)}>{b.available ? 'Available' : 'Unavailable'}</button></td>
              <td><button className="text-btn danger" onClick={() => confirm(`Remove ${b.name}?`) && app.removeButcher(b.id)}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProductsTab({ store }: { store: Store }) {
  const app = useApp()
  return (
    <div className="panel">
      <p className="muted small mb">Product details and prices are managed by Head Office. Mark items available or unavailable for {store.area} only.</p>
      <table className="table">
        <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Availability</th></tr></thead>
        <tbody>
          {app.db.products.map((p) => {
            const on = app.isAvailable(store.id, p.id)
            return (
              <tr key={p.id}>
                <td><div className="row gap"><Img src={p.image} alt="" className="thumb" />{p.name}</div></td>
                <td>{p.sku}</td>
                <td>{p.category}</td>
                <td><button className={`toggle ${on ? 'on' : ''}`} onClick={() => app.toggleAvailability(store.id, p.id)}>{on ? 'Available' : 'Unavailable'}</button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function SmsLogPanel({ storePhones }: { storePhones?: string[] }) {
  const { db } = useApp()
  const list = storePhones ? db.sms.filter((s) => storePhones.includes(s.to)) : db.sms
  return (
    <div className="panel">
      <p className="muted small mb">Outgoing SMS (simulated until the SMS provider is connected).</p>
      {list.length ? (
        <ul className="timeline">{list.map((s) => <li key={s.id}><strong>{s.to}</strong><span>{s.text}</span><span className="muted small">{new Date(s.at).toLocaleTimeString()}</span></li>)}</ul>
      ) : <p className="muted">No messages yet.</p>}
    </div>
  )
}

export default function Coordinator() {
  const app = useApp()
  const [tab, setTab] = useState<'orders' | 'butchers' | 'products' | 'sms'>('orders')
  const user = app.user
  if (!user || user.role !== 'coordinator') { go('/staff'); return null }
  const store = app.db.stores.find((s) => s.id === user.storeId)
  if (!store) return <div className="container section"><Empty title="No store assigned" text="Ask Head Office to assign you to a store." /></div>
  const phones = [...new Set(app.db.orders.filter((o) => o.storeId === store.id).map((o) => o.phone))]

  return (
    <section className="dash">
      <div className="container">
        <div className="dash-head">
          <div>
            <span className="eyebrow">Store coordinator</span>
            <h1 className="display">{store.name}</h1>
            <p className="muted small">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          </div>
          <div className={`pause-box ${store.paused ? 'paused' : ''}`}>
            <div>
              <strong>{store.paused ? 'Orders paused' : 'Accepting orders'}</strong>
              <span className="muted small">{store.paused ? 'New submissions (including at checkout) are blocked.' : 'Pause if the counter is overloaded.'}</span>
            </div>
            <button className={`btn btn-sm ${store.paused ? 'btn-gold' : 'btn-danger'}`} onClick={() => app.setPaused(store.id, !store.paused)}>
              {store.paused ? 'Resume orders' : 'Pause orders'}
            </button>
          </div>
        </div>
        <div className="tabs">
          {([['orders', 'Orders'], ['butchers', 'Butchers'], ['products', 'Product availability'], ['sms', 'SMS log']] as const).map(([k, l]) => (
            <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {tab === 'orders' && <OrdersTab store={store} />}
        {tab === 'butchers' && <ButchersTab store={store} />}
        {tab === 'products' && <ProductsTab store={store} />}
        {tab === 'sms' && <SmsLogPanel storePhones={phones} />}
      </div>
    </section>
  )
}
