import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useApp, go } from '../state'
import { CATEGORIES, IMG, money, uid } from '../data'
import type { Category, Product, Store, User } from '../data'
import { Empty, Img, Modal } from '../components/ui'
import { SmsLogPanel } from './Coordinator'

// ---------- Dashboard ----------
function Dashboard() {
  const { db } = useApp()
  const [storeId, setStoreId] = useState('')
  const orders = db.orders.filter((o) => !storeId || o.storeId === storeId)
  const count = (fn: (s: string) => boolean) => orders.filter((o) => fn(o.status)).length
  const pending = ['New', 'Assigned', 'In Process', 'Ready for Pickup', 'Delayed Pickup']
  const kpis = [
    ['Total orders', orders.length],
    ['Completed', count((s) => s === 'Complete')],
    ['Pending / in progress', count((s) => pending.includes(s))],
    ['Cancelled', count((s) => s === 'Cancelled')],
    ['Missed pickups', count((s) => s === 'Missed Pickup')],
    ['Order value', money(orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0))],
  ] as const
  const byStore = db.stores.map((s) => {
    const os = db.orders.filter((o) => o.storeId === s.id)
    return { s, total: os.length, done: os.filter((o) => o.status === 'Complete').length, cancelled: os.filter((o) => o.status === 'Cancelled').length, open: os.filter((o) => pending.includes(o.status)).length }
  })
  const max = Math.max(1, ...byStore.map((b) => b.total))

  return (
    <>
      <div className="row-between mb wrap gap">
        <h3 className="display-sm">Performance overview</h3>
        <select value={storeId} onChange={(e) => setStoreId(e.target.value)} aria-label="Filter by store">
          <option value="">All stores</option>
          {db.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div className="kpis kpis-6">
        {kpis.map(([l, v]) => <div key={l} className="kpi static"><span>{l}</span><strong>{v}</strong></div>)}
      </div>
      <div className="panel">
        <h3 className="display-sm">Orders by store</h3>
        <table className="table">
          <thead><tr><th>Store</th><th>Status</th><th>Orders</th><th className="hide-sm">Volume</th><th>Open</th><th>Completed</th><th>Cancelled</th><th>Completion</th></tr></thead>
          <tbody>
            {byStore.map(({ s, total, done, cancelled, open }) => (
              <tr key={s.id}>
                <td>{s.name}</td>
                <td>{s.active ? (s.paused ? <span className="badge badge-warn">Paused</span> : <span className="badge badge-ok">Active</span>) : <span className="badge">Inactive</span>}</td>
                <td>{total}</td>
                <td className="hide-sm"><div className="bar"><span style={{ width: `${(total / max) * 100}%` }} /></div></td>
                <td>{open}</td>
                <td>{done}</td>
                <td>{cancelled}</td>
                <td>{total ? `${Math.round((done / total) * 100)}%` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ---------- Stores ----------
const emptyStore = (): Store => ({ id: '', name: 'Iqbal Foods ', area: '', address: '', phone: '', openHour: 9, closeHour: 22, active: true, paused: false, image: IMG.heritage, rating: 5, description: '' })

function Stores() {
  const app = useApp()
  const [edit, setEdit] = useState<Store | null>(null)
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!edit || !edit.name.trim() || !edit.area.trim()) return
    const id = edit.id || edit.area.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + uid().slice(0, 4)
    app.saveStore({ ...edit, id })
    setEdit(null)
  }
  return (
    <div className="panel">
      <div className="row-between mb"><h3 className="display-sm">Stores</h3><button className="btn btn-gold btn-sm" onClick={() => setEdit(emptyStore())}>+ Add store</button></div>
      <table className="table">
        <thead><tr><th>Store</th><th className="hide-sm">Address</th><th>Hours</th><th>Coordinators</th><th>Status</th><th /></tr></thead>
        <tbody>
          {app.db.stores.map((s) => (
            <tr key={s.id}>
              <td><div className="row gap"><Img src={s.image} alt="" className="thumb" />{s.name}</div></td>
              <td className="hide-sm">{s.address}</td>
              <td>{s.openHour}:00 – {s.closeHour}:00</td>
              <td>{app.db.users.filter((u) => u.role === 'coordinator' && u.storeId === s.id).length}</td>
              <td><button className={`toggle ${s.active ? 'on' : ''}`} onClick={() => app.saveStore({ ...s, active: !s.active })}>{s.active ? 'Active' : 'Inactive'}</button></td>
              <td><button className="text-btn" onClick={() => setEdit(s)}>Edit</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {edit && (
        <Modal title={edit.id ? 'Edit store' : 'Add store'} onClose={() => setEdit(null)}>
          <form className="form grid-2" onSubmit={save}>
            <label>Store name<input required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label>Area / short name<input required value={edit.area} onChange={(e) => setEdit({ ...edit, area: e.target.value })} /></label>
            <label className="span-2">Address<input value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></label>
            <label className="span-2">Shop description<textarea rows={3} value={edit.description ?? ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></label>
            <label>Phone<input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
            <label>Image URL<input value={edit.image} onChange={(e) => setEdit({ ...edit, image: e.target.value })} /></label>
            <label>Rating<input type="number" min={0} max={5} step={0.1} value={edit.rating ?? 5} onChange={(e) => setEdit({ ...edit, rating: +e.target.value })} /></label>
            <label>Opens (hour, 24h)<input type="number" min={0} max={23} value={edit.openHour} onChange={(e) => setEdit({ ...edit, openHour: +e.target.value })} /></label>
            <label>Closes (hour, 24h)<input type="number" min={1} max={24} value={edit.closeHour} onChange={(e) => setEdit({ ...edit, closeHour: +e.target.value })} /></label>
            <label className="check span-2"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Store is active and visible to customers</label>
            <div className="modal-actions span-2"><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-gold" type="submit">Save store</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Coordinators ----------
function Coordinators() {
  const app = useApp()
  const [edit, setEdit] = useState<User | null>(null)
  const list = app.db.users.filter((u) => u.role === 'coordinator')
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!edit) return
    const prev = app.db.users.find((u) => u.id === edit.id)
    app.saveUser({ ...edit, id: edit.id || uid(), password: edit.password || prev?.password })
    setEdit(null)
  }
  return (
    <div className="panel">
      <div className="row-between mb"><h3 className="display-sm">Coordinator accounts</h3>
        <button className="btn btn-gold btn-sm" onClick={() => setEdit({ id: '', name: '', email: '', phone: '', role: 'coordinator', storeId: app.db.stores[0]?.id, password: '' })}>+ Create coordinator</button>
      </div>
      {list.length ? (
        <table className="table">
          <thead><tr><th>Name</th><th>Email (login)</th><th>Assigned store</th><th /></tr></thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.storeId ?? ''} onChange={(e) => app.saveUser({ ...u, storeId: e.target.value })} aria-label="Assigned store">
                    {app.db.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </td>
                <td className="row gap"><button className="text-btn" onClick={() => setEdit({ ...u, password: '' })}>Edit</button><button className="text-btn danger" onClick={() => confirm(`Remove ${u.name}'s access?`) && app.removeUser(u.id)}>Revoke</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <Empty title="No coordinators" text="Create a coordinator account and assign it to a store." />}
      {edit && (
        <Modal title={edit.id ? 'Edit coordinator' : 'Create coordinator'} onClose={() => setEdit(null)}>
          <form className="form" onSubmit={save}>
            <label>Full name<input required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label>Email (used to sign in)<input required type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></label>
            <label>{edit.id ? 'New password (leave to keep)' : 'Temporary password'}<input required={!edit.id} type="text" value={edit.password ?? ''} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></label>
            <label>Assigned store
              <select value={edit.storeId} onChange={(e) => setEdit({ ...edit, storeId: e.target.value })}>
                {app.db.stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <div className="modal-actions"><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-gold" type="submit">Save</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Catalogue ----------
const list = (s: string) => s.split(/[|,]/).map((x) => x.trim()).filter(Boolean)
const cleaningToText = (p: Product) => p.cleaning.map((c) => `${c.label}:${Math.round(c.loss * 100)}`).join(' | ')
const parseCleaning = (s: string) => list(s).map((part) => {
  const [label, loss] = part.split(':')
  return { label: label.trim(), loss: Math.min(0.9, Math.max(0, (parseFloat(loss) || 0) / 100)) }
})

interface Draft { id: string; sku: string; name: string; category: Category; price: string; description: string; image: string; weights: string; cuts: string; cleaning: string; portions: string; tag: string }

const toDraft = (p?: Product): Draft => ({
  id: p?.id ?? '', sku: p?.sku ?? '', name: p?.name ?? '', category: p?.category ?? 'Beef', price: String(p?.pricePerKg ?? ''),
  description: p?.description ?? '', image: p?.image ?? '', weights: p?.weights.join(', ') ?? '0.5, 1, 2',
  cuts: p?.cuts.join(' | ') ?? '', cleaning: p ? cleaningToText(p) : 'Standard trim:0', portions: p?.portions.join(' | ') ?? 'Small pieces | Medium pieces | Large pieces', tag: p?.tag ?? '',
})

function Catalogue() {
  const app = useApp()
  const [d, setD] = useState<Draft | null>(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!d) return
    const weights = list(d.weights).map(Number).filter((n) => n > 0)
    const price = parseFloat(d.price)
    if (!d.sku || !d.name || !(price > 0) || !weights.length || !list(d.cuts).length) return setErr('SKU, name, price, weights and at least one cut are required.')
    if (app.db.products.some((p) => p.sku === d.sku && p.id !== d.id)) return setErr('Another product already uses this SKU.')
    app.saveProduct({
      id: d.id || uid(), sku: d.sku.trim(), name: d.name.trim(), category: d.category, pricePerKg: price, description: d.description,
      image: d.image || IMG.rawBeef, weights, cuts: list(d.cuts), cleaning: parseCleaning(d.cleaning).length ? parseCleaning(d.cleaning) : [{ label: 'Standard', loss: 0 }],
      portions: list(d.portions).length ? list(d.portions) : ['Standard'], tag: d.tag || undefined,
    })
    setD(null)
  }
  const rows = app.db.products.filter((p) => !q || `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="panel">
      <div className="row-between mb wrap gap">
        <h3 className="display-sm">Master catalogue</h3>
        <div className="row gap">
          <input placeholder="Search name or SKU" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search catalogue" />
          <button className="btn btn-gold btn-sm" onClick={() => { setErr(''); setD(toDraft()) }}>+ Add product</button>
        </div>
      </div>
      <table className="table">
        <thead><tr><th>Product</th><th>SKU</th><th>Category</th><th>Price / kg</th><th className="hide-sm">Variations</th><th>Stores available</th><th /></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td><div className="row gap"><Img src={p.image} alt="" className="thumb" />{p.name}</div></td>
              <td>{p.sku}</td>
              <td>{p.category}</td>
              <td>{money(p.pricePerKg)}</td>
              <td className="hide-sm muted small">{p.weights.length} weights · {p.cuts.length} cuts · {p.cleaning.length} cleaning · {p.portions.length} portions</td>
              <td>{app.db.stores.filter((s) => app.isAvailable(s.id, p.id)).length}/{app.db.stores.length}</td>
              <td><button className="text-btn" onClick={() => { setErr(''); setD(toDraft(p)) }}>Edit</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      {d && (
        <Modal title={d.id ? 'Edit product' : 'Add product'} onClose={() => setD(null)} wide>
          <form className="form grid-2" onSubmit={save}>
            <label>SKU (matches Business Central)<input value={d.sku} onChange={(e) => setD({ ...d, sku: e.target.value })} /></label>
            <label>Product name<input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></label>
            <label>Category<select value={d.category} onChange={(e) => setD({ ...d, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Fallback price / kg (CAD)<input type="number" step="0.01" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value })} /></label>
            <label className="span-2">Description<textarea rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></label>
            <label>Weights (kg, comma separated)<input value={d.weights} onChange={(e) => setD({ ...d, weights: e.target.value })} /></label>
            <label>Cuts (separate with |)<input value={d.cuts} onChange={(e) => setD({ ...d, cuts: e.target.value })} /></label>
            <label>Cleaning (label:loss% | …)<input value={d.cleaning} onChange={(e) => setD({ ...d, cleaning: e.target.value })} /></label>
            <label>Portions (separate with |)<input value={d.portions} onChange={(e) => setD({ ...d, portions: e.target.value })} /></label>
            <label>Image URL<input value={d.image} onChange={(e) => setD({ ...d, image: e.target.value })} /></label>
            <label>Badge (optional)<input value={d.tag} onChange={(e) => setD({ ...d, tag: e.target.value })} placeholder="e.g. Best seller" /></label>
            {err && <p className="error span-2">{err}</p>}
            <div className="modal-actions span-2"><button type="button" className="btn btn-ghost" onClick={() => setD(null)}>Cancel</button><button className="btn btn-gold" type="submit">Save product</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

// ---------- Bulk upload ----------
const HEADERS = ['sku', 'name', 'category', 'price_per_kg', 'weights_kg', 'cuts', 'cleaning', 'portions', 'description', 'image_url']

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', inQ = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQ) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') inQ = false; else cell += ch
    } else if (ch === '"') inQ = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((c) => c.trim()))
}

interface ParsedRow { line: number; product?: Product; errors: string[]; sku: string; name: string; exists: boolean }

function BulkUpload() {
  const app = useApp()
  const [rows, setRows] = useState<ParsedRow[] | null>(null)
  const [fileName, setFileName] = useState('')
  const [fileErr, setFileErr] = useState('')

  const template = () => {
    const sample = app.db.products.slice(0, 2).map((p) => [p.sku, p.name, p.category, p.pricePerKg, p.weights.join('|'), p.cuts.join('|'), cleaningToText(p).replace(/ /g, ''), p.portions.join('|'), p.description, ''])
    const csv = [HEADERS, ...sample].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'iqbal-foods-product-template.csv'
    a.click()
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    setFileErr(''); setRows(null)
    if (!f) return
    setFileName(f.name)
    if (!/\.csv$/i.test(f.name)) return setFileErr('Please save your Excel sheet as CSV (File → Save As → CSV) and upload the .csv file.')
    const data = parseCsv(await f.text())
    const head = data[0]?.map((h) => h.trim().toLowerCase()) ?? []
    const missing = HEADERS.slice(0, 5).filter((h) => !head.includes(h))
    if (missing.length) return setFileErr(`Missing required columns: ${missing.join(', ')}`)
    const col = (r: string[], k: string) => (r[head.indexOf(k)] ?? '').trim()
    const seen = new Set<string>()
    setRows(data.slice(1).map((r, i) => {
      const errors: string[] = []
      const sku = col(r, 'sku'), name = col(r, 'name'), category = col(r, 'category'), price = parseFloat(col(r, 'price_per_kg'))
      const weights = list(col(r, 'weights_kg')).map(Number).filter((n) => n > 0)
      if (!sku) errors.push('SKU is required')
      else if (seen.has(sku)) errors.push('Duplicate SKU in file')
      seen.add(sku)
      if (!name) errors.push('Name is required')
      if (!(CATEGORIES as readonly string[]).includes(category)) errors.push(`Category must be one of ${CATEGORIES.join(', ')}`)
      if (!(price > 0)) errors.push('Price must be a positive number')
      if (!weights.length) errors.push('At least one weight is required')
      const existing = app.db.products.find((p) => p.sku === sku)
      const product: Product | undefined = errors.length ? undefined : {
        id: existing?.id ?? uid(), sku, name, category: category as Category, pricePerKg: price, weights,
        cuts: list(col(r, 'cuts')).length ? list(col(r, 'cuts')) : existing?.cuts ?? ['Standard'],
        cleaning: parseCleaning(col(r, 'cleaning')).length ? parseCleaning(col(r, 'cleaning')) : existing?.cleaning ?? [{ label: 'Standard', loss: 0 }],
        portions: list(col(r, 'portions')).length ? list(col(r, 'portions')) : existing?.portions ?? ['Standard'],
        description: col(r, 'description') || existing?.description || '', image: col(r, 'image_url') || existing?.image || IMG.rawBeef, tag: existing?.tag,
      }
      return { line: i + 2, product, errors, sku, name, exists: !!existing }
    }))
  }

  const valid = rows?.filter((r) => r.product) ?? []
  return (
    <div className="panel">
      <h3 className="display-sm">Bulk product upload</h3>
      <p className="muted small">Create or update master products in bulk. Rows are matched by SKU: existing SKUs are updated, new SKUs are created. Store-level availability is not changed.</p>
      <div className="upload-row">
        <label className="dropzone">
          <input type="file" accept=".csv,.xlsx,.xls" onChange={onFile} hidden />
          <strong>Choose a file</strong>
          <span className="muted small">{fileName || 'CSV exported from Excel'}</span>
        </label>
        <button className="btn btn-outline btn-sm" onClick={template}>Download template</button>
      </div>
      {fileErr && <p className="error">{fileErr}</p>}
      {rows && (
        <>
          <div className="row gap mb wrap">
            <span className="badge badge-ok">{valid.filter((r) => !r.exists).length} new</span>
            <span className="badge badge-info">{valid.filter((r) => r.exists).length} updates</span>
            <span className="badge badge-bad">{rows.length - valid.length} with errors</span>
          </div>
          <table className="table">
            <thead><tr><th>Row</th><th>SKU</th><th>Name</th><th>Result</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.line}>
                  <td>{r.line}</td><td>{r.sku || '—'}</td><td>{r.name || '—'}</td>
                  <td>{r.errors.length ? <span className="error small">{r.errors.join('; ')}</span> : <span className="muted small">{r.exists ? 'Will update' : 'Will create'}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setRows(null)}>Discard</button>
            <button className="btn btn-gold" disabled={!valid.length} onClick={() => { app.bulkUpsert(valid.map((r) => r.product!)); setRows(null); setFileName('') }}>
              Import {valid.length} valid row{valid.length === 1 ? '' : 's'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default function Admin() {
  const app = useApp()
  const [tab, setTab] = useState<'dash' | 'stores' | 'coords' | 'catalogue' | 'upload' | 'sms'>('dash')
  if (!app.user || app.user.role !== 'admin') { go('/staff'); return null }
  return (
    <section className="dash">
      <div className="container">
        <div className="dash-head">
          <div>
            <span className="eyebrow">Head Office</span>
            <h1 className="display">Administration</h1>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => confirm('Reset all demo data?') && app.resetDemo()}>Reset demo data</button>
        </div>
        <div className="tabs">
          {([['dash', 'Dashboard'], ['stores', 'Stores'], ['coords', 'Coordinators'], ['catalogue', 'Master catalogue'], ['upload', 'Bulk upload'], ['sms', 'SMS log']] as const).map(([k, l]) => (
            <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        {tab === 'dash' && <Dashboard />}
        {tab === 'stores' && <Stores />}
        {tab === 'coords' && <Coordinators />}
        {tab === 'catalogue' && <Catalogue />}
        {tab === 'upload' && <BulkUpload />}
        {tab === 'sms' && <SmsLogPanel />}
      </div>
    </section>
  )
}
