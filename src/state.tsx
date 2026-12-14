import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  SEED_BUTCHERS, SEED_PRODUCTS, SEED_STORES, SEED_USERS, PICKUP_WINDOWS, PLATFORM_COMMISSION,
  todayISO, uid,
} from './data'
import type { Butcher, CartItem, Order, OrderStatus, Product, SmsLog, Store, User } from './data'

interface DB {
  users: User[]
  stores: Store[]
  products: Product[]
  butchers: Butcher[]
  orders: Order[]
  unavailable: Record<string, string[]> // storeId -> productIds marked unavailable
  sessionUserId: string | null
  selectedStoreId: string | null
  cart: CartItem[]
  orderSeq: number
  sms: SmsLog[]
}

const KEY = 'iqbal-foods-v1'

function seedOrders(): Order[] {
  const now = Date.now()
  const mk = (n: number, status: OrderStatus, win: number, butcherId?: string, cancelRequest?: 'pending'): Order => {
    const p = SEED_PRODUCTS[n % SEED_PRODUCTS.length]
    const item: CartItem = {
      key: uid(), productId: p.id, name: p.name, image: p.image, sku: p.sku,
      weight: p.weights[1] ?? p.weights[0], cut: p.cuts[0], cleaning: p.cleaning[1].label,
      cleaningLoss: p.cleaning[1].loss, portion: p.portions[0], qty: 1,
      unitPrice: +(p.pricePerKg * (p.weights[1] ?? p.weights[0])).toFixed(2), ackWeight: true, ackCleaning: true,
    }
    return {
      id: uid(), ref: `IQ-TC-${1000 + n}`, customerId: 'seed', customerName: ['Ayesha K.', 'Omar S.', 'Fatima R.', 'Hassan M.', 'Zainab A.'][n % 5],
      phone: '+1 416 555 01' + (10 + n), storeId: 'thorncliffe', items: [item], total: item.unitPrice,
      pickupDate: todayISO(), pickupWindow: win, status, butcherId, cancelRequest,
      createdAt: now - (6 - n) * 3600_000, history: [{ status: 'New', at: now - (6 - n) * 3600_000 }],
    }
  }
  return [
    mk(1, 'New', 4),
    mk(2, 'Assigned', 3, 'b1'),
    mk(3, 'In Process', 2, 'b2', 'pending'),
    mk(4, 'Ready for Pickup', 1, 'b1'),
    mk(5, 'Complete', 0, 'b2'),
  ]
}

function initialDB(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const stored = JSON.parse(raw) as DB
      const seededIds = new Set(SEED_STORES.map((s) => s.id))
      const stores = SEED_STORES.map((seed) => {
        const saved = stored.stores.find((s) => s.id === seed.id)
        return saved ? { ...seed, ...saved, name: seed.name, rating: saved.rating ?? seed.rating, description: saved.description ?? seed.description } : seed
      })
      const userIds = new Set(stored.users.map((u) => u.id))
      const users = [...stored.users, ...SEED_USERS.filter((u) => !userIds.has(u.id))]
      return { ...stored, users, stores: [...stores, ...stored.stores.filter((s) => !seededIds.has(s.id))] }
    }
  } catch { /* ignore corrupt storage */ }
  return {
    users: SEED_USERS, stores: SEED_STORES, products: SEED_PRODUCTS, butchers: SEED_BUTCHERS,
    orders: seedOrders(), unavailable: { thorncliffe: ['lamb-shoulder'], mississauga: [] },
    sessionUserId: null, selectedStoreId: null, cart: [], orderSeq: 1100, sms: [],
  }
}

export interface Toast { id: string; title: string; text: string }

function useStoreValue() {
  const [db, setDb] = useState<DB>(initialDB)
  const [toasts, setToasts] = useState<Toast[]>([])
  const otpRef = useRef<Record<string, string>>({})

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(db)) }
    catch { console.warn('Iqbal Foods: local storage is full — recent changes are kept for this session only.') }
  }, [db])

  const toast = useCallback((title: string, text: string) => {
    const t = { id: uid(), title, text }
    setToasts((ts) => [...ts, t])
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== t.id)), 5000)
  }, [])

  /** Simulated SMS gateway — swap for the selected SMS provider (SOW §8). */
  const sms = useCallback((to: string, text: string) => {
    setDb((d) => ({ ...d, sms: [{ id: uid(), to, text, at: Date.now() }, ...d.sms].slice(0, 50) }))
    toast(`SMS → ${to}`, text)
  }, [toast])

  // Auto-mark uncollected orders as Missed Pickup after store closing (SOW 7.5)
  useEffect(() => {
    const tick = () => setDb((d) => {
      const now = new Date(); const today = todayISO()
      let changed = false
      const orders = d.orders.map((o) => {
        if (o.status !== 'Ready for Pickup' && o.status !== 'Delayed Pickup') return o
        const store = d.stores.find((s) => s.id === o.storeId)
        const closed = o.pickupDate < today || (o.pickupDate === today && store && now.getHours() >= store.closeHour)
        if (!closed) return o
        changed = true
        return { ...o, status: 'Missed Pickup' as OrderStatus, history: [...o.history, { status: 'Missed Pickup' as OrderStatus, at: Date.now() }] }
      })
      return changed ? { ...d, orders } : d
    })
    tick()
    const t = setInterval(tick, 60_000)
    return () => clearInterval(t)
  }, [])

  const user = db.users.find((u) => u.id === db.sessionUserId) ?? null
  const selectedStore = db.stores.find((s) => s.id === db.selectedStoreId) ?? null

  const isAvailable = useCallback(
    (storeId: string, productId: string) => {
      if ((db.unavailable[storeId] ?? []).includes(productId)) return false
      // Owner-run shops only list products from the categories they sell.
      const cats = db.stores.find((s) => s.id === storeId)?.categories
      if (!cats?.length) return true
      const product = db.products.find((p) => p.id === productId)
      return !!product && cats.includes(product.category)
    },
    [db.unavailable, db.stores, db.products],
  )

  const updateOrder = (id: string, fn: (o: Order) => Order) =>
    setDb((d) => ({ ...d, orders: d.orders.map((o) => (o.id === id ? fn(o) : o)) }))

  const withStatus = (o: Order, status: OrderStatus): Order => ({
    ...o, status, cancelRequest: status === 'Cancelled' ? undefined : o.cancelRequest,
    history: [...o.history, { status, at: Date.now() }],
  })

  const STATUS_SMS: Partial<Record<OrderStatus, (o: Order) => string>> = {
    'In Process': (o) => `Iqbal Foods: your order ${o.ref} is now being prepared by our butchers.`,
    'Ready for Pickup': (o) => `Iqbal Foods: order ${o.ref} is ready for pickup (${PICKUP_WINDOWS[o.pickupWindow].label}).`,
    Complete: (o) => `Iqbal Foods: order ${o.ref} has been collected. Thank you for shopping with us!`,
  }

  return {
    db, toasts, user, selectedStore, isAvailable, sms,
    dismissToast: (id: string) => setToasts((ts) => ts.filter((t) => t.id !== id)),

    // ----- Auth -----
    requestOtp(phone: string) {
      const code = String(Math.floor(100000 + Math.random() * 900000))
      otpRef.current[phone] = code
      sms(phone, `Your Iqbal Foods verification code is ${code}. It expires in 5 minutes.`)
    },
    verifyOtp: (phone: string, code: string) => otpRef.current[phone] === code.trim(),
    findCustomer: (phone: string) => db.users.find((u) => u.role === 'customer' && u.phone === phone),
    signInCustomer(data: { name?: string; email?: string; phone: string }) {
      setDb((d) => {
        const existing = d.users.find((u) => u.role === 'customer' && u.phone === data.phone)
        if (existing) return { ...d, sessionUserId: existing.id }
        const nu: User = { id: uid(), name: data.name ?? '', email: data.email ?? '', phone: data.phone, role: 'customer' }
        return { ...d, users: [...d.users, nu], sessionUserId: nu.id }
      })
    },
    /** Testing shortcut: signs in a demo customer without OTP. Remove before production. */
    guestLogin() {
      setDb((d) => {
        const phone = '+14165550000'
        const existing = d.users.find((u) => u.role === 'customer' && u.phone === phone)
        if (existing) return { ...d, sessionUserId: existing.id }
        const guest: User = { id: 'u-guest', name: 'Guest Customer', email: 'guest@iqbalfoods.demo', phone, role: 'customer' }
        return { ...d, users: [...d.users, guest], sessionUserId: guest.id }
      })
    },
    staffLogin(email: string, password: string): User | null {
      const u = db.users.find((x) => x.role !== 'customer' && x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (u) setDb((d) => ({ ...d, sessionUserId: u.id }))
      return u ?? null
    },
    logout: () => setDb((d) => ({ ...d, sessionUserId: null })),
    emailTaken: (email: string) => db.users.some((u) => u.role !== 'customer' && u.email.toLowerCase() === email.trim().toLowerCase()),

    // ----- Shop owner -----
    /** Creates the owner account and their shop in one step, then signs the owner in. */
    registerOwner(owner: { name: string; email: string; phone: string; password: string }, shop: Omit<Store, 'id' | 'ownerId' | 'active' | 'paused' | 'commissionRate' | 'onboardedAt'>): Store {
      const base = shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shop'
      let id = base
      for (let n = 2; db.stores.some((s) => s.id === id); n++) id = `${base}-${n}`
      const userId = uid()
      const store: Store = { ...shop, id, ownerId: userId, active: true, paused: false, commissionRate: PLATFORM_COMMISSION, onboardedAt: Date.now() }
      const user: User = { id: userId, name: owner.name, email: owner.email.trim(), phone: owner.phone, password: owner.password, role: 'owner', storeId: id }
      setDb((d) => ({
        ...d, users: [...d.users, user], stores: [...d.stores, store],
        unavailable: { ...d.unavailable, [id]: [] }, sessionUserId: userId,
      }))
      return store
    },

    // ----- Store & cart -----
    selectStore: (id: string) => setDb((d) => ({ ...d, selectedStoreId: id, cart: d.selectedStoreId === id ? d.cart : [] })),
    addToCart: (item: CartItem) => setDb((d) => {
      const same = d.cart.find((c) => c.productId === item.productId && c.weight === item.weight && c.cut === item.cut && c.cleaning === item.cleaning && c.portion === item.portion)
      if (same) return { ...d, cart: d.cart.map((c) => (c === same ? { ...c, qty: c.qty + item.qty } : c)) }
      return { ...d, cart: [...d.cart, item] }
    }),
    setQty: (key: string, qty: number) => setDb((d) => ({ ...d, cart: d.cart.map((c) => (c.key === key ? { ...c, qty: Math.max(1, qty) } : c)) })),
    removeFromCart: (key: string) => setDb((d) => ({ ...d, cart: d.cart.filter((c) => c.key !== key) })),

    placeOrder(pickupWindow: number, notes: string): { ok: true; order: Order } | { ok: false; error: string } {
      const store = db.stores.find((s) => s.id === db.selectedStoreId)
      if (!user || !store) return { ok: false, error: 'Please sign in and select a store.' }
      if (!store.active) return { ok: false, error: 'This store is not currently active.' }
      if (store.paused) return { ok: false, error: `${store.name} has temporarily paused new orders. Please try again shortly.` }
      const unavailable = db.cart.filter((c) => !isAvailable(store.id, c.productId))
      if (unavailable.length) return { ok: false, error: `${unavailable.map((c) => c.name).join(', ')} is no longer available at this store.` }
      const seq = db.orderSeq + 1
      const code = store.area.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase()
      const order: Order = {
        id: uid(), ref: `IQ-${code}-${seq}`, customerId: user.id, customerName: user.name, phone: user.phone,
        storeId: store.id, items: db.cart, total: +db.cart.reduce((s, c) => s + c.unitPrice * c.qty, 0).toFixed(2),
        pickupDate: todayISO(), pickupWindow, status: 'New', notes, createdAt: Date.now(),
        history: [{ status: 'New', at: Date.now() }],
      }
      setDb((d) => ({ ...d, orders: [order, ...d.orders], cart: [], orderSeq: seq }))
      sms(user.phone, `Iqbal Foods: order ${order.ref} confirmed at ${store.area}. Pickup today ${PICKUP_WINDOWS[pickupWindow].label}.`)
      return { ok: true, order }
    },

    // Customer cancellation (SOW 7.3)
    requestCancel(o: Order) {
      if (o.status === 'New' || o.status === 'Assigned') {
        updateOrder(o.id, (x) => withStatus(x, 'Cancelled'))
        sms(o.phone, `Iqbal Foods: order ${o.ref} has been cancelled as requested.`)
      } else if (o.status === 'In Process' || o.status === 'Ready for Pickup') {
        updateOrder(o.id, (x) => ({ ...x, cancelRequest: 'pending', history: [...x.history, { status: 'Cancellation requested', at: Date.now() }] }))
        toast('Request sent', 'Your cancellation request has been sent to the store for approval.')
      }
    },

    // ----- Coordinator -----
    assignButcher(o: Order, butcherId: string) {
      updateOrder(o.id, (x) => (x.status === 'New' ? { ...withStatus(x, 'Assigned'), butcherId } : { ...x, butcherId }))
    },
    setStatus(o: Order, status: OrderStatus) {
      updateOrder(o.id, (x) => withStatus(x, status))
      const msg = STATUS_SMS[status]
      if (msg) sms(o.phone, msg(o))
    },
    decideCancel(o: Order, approve: boolean) {
      if (approve) {
        updateOrder(o.id, (x) => withStatus(x, 'Cancelled'))
        sms(o.phone, `Iqbal Foods: your cancellation request for ${o.ref} was approved.`)
      } else {
        updateOrder(o.id, (x) => ({ ...x, cancelRequest: 'rejected', history: [...x.history, { status: 'Cancellation rejected', at: Date.now() }] }))
        sms(o.phone, `Iqbal Foods: your cancellation request for ${o.ref} could not be approved as preparation is underway.`)
      }
    },
    sendReminder(o: Order) {
      if (o.reminderSent) return
      updateOrder(o.id, (x) => ({ ...x, reminderSent: true }))
      sms(o.phone, `Iqbal Foods reminder: order ${o.ref} is waiting for you. Please collect before the store closes.`)
    },
    addButcher: (storeId: string, name: string) => setDb((d) => ({ ...d, butchers: [...d.butchers, { id: uid(), storeId, name, available: true }] })),
    removeButcher: (id: string) => setDb((d) => ({ ...d, butchers: d.butchers.filter((b) => b.id !== id) })),
    toggleButcher: (id: string) => setDb((d) => ({ ...d, butchers: d.butchers.map((b) => (b.id === id ? { ...b, available: !b.available } : b)) })),
    toggleAvailability: (storeId: string, productId: string) => setDb((d) => {
      const list = d.unavailable[storeId] ?? []
      return { ...d, unavailable: { ...d.unavailable, [storeId]: list.includes(productId) ? list.filter((p) => p !== productId) : [...list, productId] } }
    }),
    setPaused: (storeId: string, paused: boolean) => setDb((d) => ({ ...d, stores: d.stores.map((s) => (s.id === storeId ? { ...s, paused } : s)) })),

    // ----- Head Office -----
    saveStore: (s: Store) => setDb((d) => ({
      ...d,
      stores: d.stores.some((x) => x.id === s.id) ? d.stores.map((x) => (x.id === s.id ? s : x)) : [...d.stores, s],
      unavailable: d.unavailable[s.id] ? d.unavailable : { ...d.unavailable, [s.id]: [] },
    })),
    saveUser: (u: User) => setDb((d) => ({
      ...d, users: d.users.some((x) => x.id === u.id) ? d.users.map((x) => (x.id === u.id ? u : x)) : [...d.users, u],
    })),
    removeUser: (id: string) => setDb((d) => ({ ...d, users: d.users.filter((u) => u.id !== id) })),
    saveProduct: (p: Product) => setDb((d) => ({
      ...d, products: d.products.some((x) => x.id === p.id) ? d.products.map((x) => (x.id === p.id ? p : x)) : [...d.products, p],
    })),
    bulkUpsert: (rows: Product[]) => setDb((d) => {
      const bySku = new Map(d.products.map((p) => [p.sku, p]))
      rows.forEach((r) => {
        const prev = bySku.get(r.sku)
        bySku.set(r.sku, prev ? { ...prev, ...r, id: prev.id, image: r.image || prev.image } : r)
      })
      return { ...d, products: [...bySku.values()] }
    }),
    resetDemo: () => { localStorage.removeItem(KEY); location.reload() },
  }
}

type Ctx = ReturnType<typeof useStoreValue>
const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be inside AppProvider')
  return ctx
}

// ---------- Tiny hash router ----------
// eslint-disable-next-line react-refresh/only-export-components
export function useRoute() {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/')
  useEffect(() => {
    const on = () => { setHash(location.hash.slice(1) || '/'); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return useMemo(() => {
    const [path, qs = ''] = hash.split('?')
    return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs) }
  }, [hash])
}

// eslint-disable-next-line react-refresh/only-export-components
export const go = (to: string) => { location.hash = to }
