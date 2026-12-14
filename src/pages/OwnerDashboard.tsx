import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import gsap from 'gsap'
import { useApp, go, useRoute } from '../state'
import { CATEGORY_IMAGES, ORDER_STATUSES, PICKUP_WINDOWS, PLATFORM_COMMISSION, money, uid } from '../data'
import type { Order, Store } from '../data'
import { Empty, Modal, StatusBadge } from '../components/ui'
import { CategoryPicker, GalleryPicker, HOURS, LogoPicker, hourLabel } from '../components/ShopFields'

const TABS = ['Overview', 'Storefront', 'Orders', 'Customers', 'Team'] as const
type Tab = (typeof TABS)[number]
const CLOSED = ['Complete', 'Cancelled', 'Missed Pickup']
const date = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export default function OwnerDashboard() {
  const app = useApp()
  const { query } = useRoute()
  const user = app.user
  const store = app.db.stores.find((s) => s.id === user?.storeId)
  const tab = (TABS.find((t) => t.toLowerCase() === query.get('tab')) ?? 'Overview') as Tab
  const body = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!body.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.from(body.current!.children, { autoAlpha: 0, y: 14, duration: 0.45, stagger: 0.06, ease: 'power2.out' })
    }, body)
    return () => ctx.revert()
  }, [tab])

  if (!user || user.role !== 'owner') { go('/owner/login'); return null }
  if (!store) {
    return <div className="container section"><Empty title="No shop yet" text="Finish onboarding to create your shop." action={<a className="btn btn-gold" href="#/owner/onboard">Start onboarding</a>} /></div>
  }

  const orders = app.db.orders.filter((o) => o.storeId === store.id)
  return (
    <section className="dash owner-dash">
      <div className="container">
        <div className="dash-head">
          <div className="owner-id">
            <span className="owner-logo">{store.logo ? <img src={store.logo} alt="" /> : store.name[0]}</span>
            <div>
              <span className="eyebrow">Shop owner · {user.name}</span>
              <h1 className="display">{store.name}</h1>
            </div>
          </div>
          <div className="row gap">
            {!store.active ? <span className="badge badge-bad">Hidden</span> : store.paused ? <span className="badge badge-warn">Orders paused</span> : <span className="badge badge-ok">Live</span>}
            <a className="btn btn-outline btn-sm" href={`#/store/${store.id}/shop`}>View storefront</a>
          </div>
        </div>
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'active' : ''} onClick={() => go(`/owner?tab=${t.toLowerCase()}`)}>{t}</button>
          ))}
        </div>
        <div ref={body} key={tab}>
          {tab === 'Overview' && <Overview store={store} orders={orders} />}
          {tab === 'Storefront' && <Storefront store={store} />}
          {tab === 'Orders' && <OrdersTab orders={orders} />}
          {tab === 'Customers' && <Customers orders={orders} />}
          {tab === 'Team' && <Team store={store} />}
        </div>
      </div>
    </section>
  )
}

function Overview({ store, orders }: { store: Store; orders: Order[] }) {
  const app = useApp()
  const rate = store.commissionRate ?? PLATFORM_COMMISSION
  const completed = orders.filter((o) => o.status === 'Complete')
  const gross = completed.reduce((s, o) => s + o.total, 0)
  const customers = new Set(orders.map((o) => o.phone)).size
  const active = orders.filter((o) => !CLOSED.includes(o.status)).length
  const setup = [
    { label: 'Add a logo', done: !!store.logo },
    { label: 'Upload storefront images', done: !!store.gallery?.length },
    { label: 'Invite a coordinator', done: app.db.users.some((u) => u.role === 'coordinator' && u.storeId === store.id) },
  ]
  return (
    <>
      <div className="kpis kpis-6">
        <div className="kpi"><span>Total orders</span><strong>{orders.length}</strong></div>
        <div className="kpi"><span>Active now</span><strong>{active}</strong></div>
        <div className="kpi"><span>Customers</span><strong>{customers}</strong></div>
        <div className="kpi"><span>Completed sales</span><strong>{money(gross)}</strong></div>
        <div className="kpi"><span>Platform fee ({Math.round(rate * 100)}%)</span><strong>{money(gross * rate)}</strong></div>
        <div className="kpi"><span>Your earnings</span><strong className="gold">{money(gross * (1 - rate))}</strong></div>
      </div>
      {setup.some((s) => !s.done) && (
        <div className="panel owner-setup">
          <div><span className="eyebrow">Finish setting up</span><p className="muted small">A complete storefront helps customers trust and choose your shop.</p></div>
          <ul>{setup.map((s) => <li key={s.label} className={s.done ? 'done' : ''}><span>{s.done ? '✓' : '○'}</span>{s.label}</li>)}</ul>
          <a className="btn btn-outline btn-sm" href={setup[0].done && setup[1].done ? '#/owner?tab=team' : '#/owner?tab=storefront'}>Continue setup</a>
        </div>
      )}
      <div className="panel">
        <div className="row-between"><h3 className="display-sm">Recent orders</h3><a className="text-btn" href="#/owner?tab=orders">View all</a></div>
        <OrderTable orders={orders.slice(0, 6)} rate={rate} />
      </div>
      <p className="muted small">Platform fee is {Math.round(rate * 100)}% of each completed order. Customers pay in store at pickup.</p>
    </>
  )
}

function OrderTable({ orders, rate }: { orders: Order[]; rate?: number }) {
  if (!orders.length) return <p className="muted">No orders yet. Share your storefront link to get your first customers.</p>
  return (
    <table className="table">
      <thead><tr><th>Order</th><th>Customer</th><th>Pickup</th><th>Total</th>{rate !== undefined && <th>Fee</th>}<th>Status</th></tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td><strong>{o.ref}</strong><br /><span className="muted small">{date(o.createdAt)}</span></td>
            <td>{o.customerName}<br /><span className="muted small">{o.phone}</span></td>
            <td>{PICKUP_WINDOWS[o.pickupWindow].label}</td>
            <td>{money(o.total)}</td>
            {rate !== undefined && <td className="muted">{o.status === 'Complete' ? money(o.total * rate) : '—'}</td>}
            <td><StatusBadge status={o.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function OrdersTab({ orders }: { orders: Order[] }) {
  const [status, setStatus] = useState('')
  const list = status ? orders.filter((o) => o.status === status) : orders
  return (
    <div className="panel">
      <div className="row-between toolbar">
        <h3 className="display-sm">All orders</h3>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <OrderTable orders={list} rate={PLATFORM_COMMISSION} />
      <p className="muted small mt">Preparation, butcher assignment and pickup are handled by your coordinators.</p>
    </div>
  )
}

function Customers({ orders }: { orders: Order[] }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const customers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; orders: Order[]; spent: number; last: number }>()
    orders.forEach((o) => {
      const c = map.get(o.phone) ?? { name: o.customerName, phone: o.phone, orders: [], spent: 0, last: 0 }
      c.orders.push(o)
      if (o.status !== 'Cancelled') c.spent += o.total
      c.last = Math.max(c.last, o.createdAt)
      map.set(o.phone, c)
    })
    return [...map.values()].sort((a, b) => b.last - a.last)
  }, [orders])
  const term = q.trim().toLowerCase()
  const list = customers.filter((c) => !term || c.name.toLowerCase().includes(term) || c.phone.includes(term))

  return (
    <div className="panel">
      <div className="row-between toolbar">
        <h3 className="display-sm">Customers · {customers.length}</h3>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" aria-label="Search customers" />
      </div>
      {!list.length ? <p className="muted">{customers.length ? 'No customers match your search.' : 'Customers appear here after their first order.'}</p> : (
        <table className="table">
          <thead><tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Last order</th><th /></tr></thead>
          <tbody>
            {list.map((c) => (
              <CustomerRow key={c.phone} c={c} open={open === c.phone} toggle={() => setOpen(open === c.phone ? null : c.phone)} />
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function CustomerRow({ c, open, toggle }: { c: { name: string; phone: string; orders: Order[]; spent: number; last: number }; open: boolean; toggle: () => void }) {
  return (
    <>
      <tr className="row-click" onClick={toggle}>
        <td><strong>{c.name}</strong></td>
        <td>{c.phone}</td>
        <td>{c.orders.length}</td>
        <td>{money(c.spent)}</td>
        <td>{date(c.last)}</td>
        <td><button className="text-btn" aria-expanded={open} onClick={(e) => { e.stopPropagation(); toggle() }}>{open ? 'Hide' : 'Details'}</button></td>
      </tr>
      {open && (
        <tr className="row-detail">
          <td colSpan={6}>
            {c.orders.map((o) => (
              <div key={o.id} className="sum-row"><span>{o.ref} · {date(o.createdAt)} · {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</span><strong>{money(o.total)} <StatusBadge status={o.status} /></strong></div>
            ))}
          </td>
        </tr>
      )}
    </>
  )
}

function Storefront({ store }: { store: Store }) {
  const app = useApp()
  const [s, setS] = useState<Store>(store)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const set = (patch: Partial<Store>) => { setS({ ...s, ...patch }); setSaved(false) }

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (s.name.trim().length < 2) return setError('Shop name is required.')
    if (s.closeHour <= s.openHour) return setError('Closing time must be after opening time.')
    if (s.categories && !s.categories.length) return setError('Select at least one category.')
    setError('')
    const cover = s.gallery?.[0] ?? (s.categories?.[0] ? CATEGORY_IMAGES[s.categories[0]] : s.image)
    app.saveStore({ ...s, name: s.name.trim(), image: cover })
    setSaved(true)
  }

  return (
    <form className="owner-front" onSubmit={save}>
      <div className="panel">
        <h3 className="display-sm">Visibility</h3>
        <div className="owner-toggles">
          <label className="check"><input type="checkbox" checked={s.active} onChange={(e) => set({ active: e.target.checked })} /><span><strong>Show my shop</strong><br /><span className="muted small">Hidden shops don't appear in the store list.</span></span></label>
          <label className="check"><input type="checkbox" checked={!s.paused} onChange={(e) => set({ paused: !e.target.checked })} /><span><strong>Accept new orders</strong><br /><span className="muted small">Pause when you're too busy — customers can still browse.</span></span></label>
        </div>
      </div>
      <div className="panel">
        <h3 className="display-sm">Shop details</h3>
        <div className="form">
          <div className="grid-2">
            <label>Shop name<input value={s.name} onChange={(e) => set({ name: e.target.value })} /></label>
            <label>Neighbourhood<input value={s.area} onChange={(e) => set({ area: e.target.value })} /></label>
          </div>
          <label>Description<textarea rows={3} maxLength={280} value={s.description ?? ''} onChange={(e) => set({ description: e.target.value })} /></label>
          <div className="grid-2">
            <label>Address<input value={s.address} onChange={(e) => set({ address: e.target.value })} /></label>
            <label>Phone<input value={s.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
            <label>Opens at<select value={s.openHour} onChange={(e) => set({ openHour: +e.target.value })}>{HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></label>
            <label>Closes at<select value={s.closeHour} onChange={(e) => set({ closeHour: +e.target.value })}>{HOURS.map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></label>
          </div>
        </div>
      </div>
      <div className="panel">
        <h3 className="display-sm">Brand & landing page</h3>
        <LogoPicker value={s.logo} onChange={(logo) => set({ logo })} name={s.name} />
        <span className="onb-label mt">Storefront images</span>
        <GalleryPicker value={s.gallery ?? []} onChange={(gallery) => set({ gallery })} />
      </div>
      <div className="panel">
        <h3 className="display-sm">Categories</h3>
        <p className="muted small">{s.categories ? 'Only products in these categories appear in your shop.' : 'Your shop currently lists every category. Select specific ones to narrow it down.'}</p>
        <CategoryPicker value={s.categories ?? []} onChange={(categories) => set({ categories })} />
      </div>
      <div className="owner-save">
        {error && <p className="error" role="alert">{error}</p>}
        {saved && <span className="chip-ok">✓ Storefront saved</span>}
        <button type="submit" className="btn btn-gold">Save storefront</button>
      </div>
    </form>
  )
}

function Team({ store }: { store: Store }) {
  const app = useApp()
  const team = app.db.users.filter((u) => u.role === 'coordinator' && u.storeId === store.id)
  const butchers = app.db.butchers.filter((b) => b.storeId === store.id)
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (f.name.trim().length < 2) return setError('Enter the coordinator\'s name.')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setError('Enter a valid email.')
    if (app.emailTaken(f.email)) return setError('This email is already in use.')
    if (f.password.length < 6) return setError('Password must be at least 6 characters.')
    app.saveUser({ id: uid(), name: f.name.trim(), email: f.email.trim(), phone: f.phone, password: f.password, role: 'coordinator', storeId: store.id })
    setF({ name: '', email: '', phone: '', password: '' }); setError(''); setAdding(false)
  }

  return (
    <>
      <div className="panel">
        <div className="row-between">
          <div><h3 className="display-sm">Coordinators</h3><p className="muted small">Coordinators run day-to-day orders for {store.name}. They sign in through Staff sign in.</p></div>
          <button className="btn btn-gold btn-sm" onClick={() => setAdding(true)}>+ Add coordinator</button>
        </div>
        {!team.length ? <p className="muted">No coordinators yet. Add one so orders can be prepared and handed over.</p> : (
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th /></tr></thead>
            <tbody>
              {team.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td><td>{u.email}</td><td>{u.phone || '—'}</td>
                  <td><button className="text-btn danger" onClick={() => confirm(`Remove ${u.name}?`) && app.removeUser(u.id)}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="panel">
        <h3 className="display-sm">Butchers · {butchers.length}</h3>
        <p className="muted small">Managed by your coordinators. {butchers.filter((b) => b.available).length} available now.</p>
        <div className="row gap wrap">{butchers.map((b) => <span key={b.id} className={`badge ${b.available ? 'badge-ok' : ''}`}>{b.name}</span>)}</div>
      </div>
      {adding && (
        <Modal title="Add coordinator" onClose={() => setAdding(false)}>
          <form className="form" onSubmit={add}>
            <label>Full name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
            <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
            <label>Phone (optional)<input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
            <label>Temporary password<input type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn-gold">Add coordinator</button></div>
          </form>
        </Modal>
      )}
    </>
  )
}
