import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { useApp } from '../state'
import { HOME_CATEGORY_CARDS, money } from '../data'
import type { Product, Store } from '../data'
import { Img } from './ui'

const RECENT_KEY = 'iqbal-recent-searches'
const loadRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]').slice(0, 5) } catch { return [] }
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const matches = (haystack: string, tokens: string[]) => { const h = norm(haystack); return tokens.every((t) => h.includes(t)) }

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
)

/** Header trigger that looks like an input and opens the universal search page. */
export function SearchTrigger() {
  const [open, setOpen] = useState(false)
  const closeSearch = useCallback(() => setOpen(false), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !open && !/INPUT|TEXTAREA|SELECT/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); setOpen(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button type="button" className="search-trigger" onClick={() => setOpen(true)} aria-label="Search shops, categories and products" aria-haspopup="dialog">
        <SearchIcon />
        <span>Search shops, cuts, products…</span>
        <kbd aria-hidden>/</kbd>
      </button>
      {open && createPortal(<SearchOverlay onClose={closeSearch} />, document.body)}
    </>
  )
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { db, selectedStore, isAvailable } = useApp()
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [term, setTerm] = useState('')
  const [recent, setRecent] = useState(loadRecent)
  const typed = q.trim()
  const loading = typed !== term

  // Debounce: the skeleton shows while the user is still typing.
  useEffect(() => {
    const t = window.setTimeout(() => setTerm(typed), typed ? 320 : 0)
    return () => window.clearTimeout(t)
  }, [typed])

  const close = useCallback(() => {
    const el = root.current
    if (!el) return onClose()
    gsap.to(el.querySelector('.search-panel'), { y: -16, autoAlpha: 0, duration: 0.18, ease: 'power2.in' })
    gsap.to(el, { autoAlpha: 0, duration: 0.2, onComplete: onClose })
  }, [onClose])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    input.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    const onHash = () => onClose()
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
    }
  }, [onClose, close])

  // Entrance animation.
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.22, ease: 'power1.out' })
      gsap.fromTo('.search-panel', { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: 'power3.out' })
    }, el)
    return () => ctx.revert()
  }, [])

  const activeStores = useMemo(() => db.stores.filter((s) => s.active), [db.stores])
  const tokens = useMemo(() => norm(term).split(/\s+/).filter(Boolean), [term])

  const storesFor = (p: Product) => activeStores.filter((s) => isAvailable(s.id, p.id))
  const bestStore = (list: Store[]) => list.find((s) => s.id === selectedStore?.id) ?? list[0]
  const catHref = (c: string) => (selectedStore?.active ? `#/store/${selectedStore.id}/shop?cat=${c}` : `#/stores?next=shop&cat=${encodeURIComponent(c)}`)

  const results = useMemo(() => {
    if (!tokens.length) return null
    const stores = activeStores.filter((s) => matches([s.name, s.area, s.address, s.description ?? '', ...(s.categories ?? [])].join(' '), tokens))
    const cats = HOME_CATEGORY_CARDS.filter((c) => matches(c.label, tokens))
    const products = db.products
      .map((p) => ({ p, at: storesFor(p) }))
      .filter(({ p, at }) => at.length && matches([p.name, p.category, p.description, p.tag ?? '', ...p.cuts].join(' '), tokens))
    return { stores, cats, products }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens, activeStores, db.products, db.unavailable])

  const popular = useMemo(
    () => db.products.filter((p) => storesFor(p).length).sort((a, b) => Number(!!b.tag) - Number(!!a.tag)).slice(0, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.products, activeStores, db.unavailable],
  )

  // Stagger results in whenever a fresh result set appears.
  useLayoutEffect(() => {
    const el = root.current
    if (!el || loading) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.sr-item', { y: 10, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, stagger: 0.035, ease: 'power2.out', clearProps: 'transform' })
    }, el)
    return () => ctx.revert()
  }, [term, loading])

  const remember = (text: string) => {
    const t = text.trim()
    if (!t) return
    const next = [t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 5)
    setRecent(next)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  }
  const clearRecent = () => { setRecent([]); localStorage.removeItem(RECENT_KEY) }
  const pick = (label?: string) => { remember(label ?? typed); onClose() }

  const firstHref = results
    ? (results.stores[0] && `#/store/${results.stores[0].id}/shop`)
      || (results.cats[0]?.category && catHref(results.cats[0].category))
      || (results.products[0] && `#/store/${bestStore(results.products[0].at).id}/product/${results.products[0].p.id}`)
    : null
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (firstHref && !loading) { remember(typed); onClose(); window.location.hash = firstHref.slice(1) }
  }

  const total = results ? results.stores.length + results.cats.length + results.products.length : 0

  return (
    <div className="search-overlay" ref={root} role="dialog" aria-modal="true" aria-label="Search">
      <div className="search-backdrop" onClick={close} />
      <div className="search-panel">
        <form className="search-bar" onSubmit={onSubmit} role="search">
          <SearchIcon />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shops, categories or products…" aria-label="Search" autoComplete="off" spellCheck={false} />
          {q && <button type="button" className="search-clear" onClick={() => { setQ(''); input.current?.focus() }} aria-label="Clear search">×</button>}
          <button type="button" className="search-esc" onClick={close}>Esc</button>
        </form>

        <div className="search-body" aria-live="polite">
          {loading && typed ? (
            <div className="search-skeleton" aria-label="Searching">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="sk-row"><span className="sk sk-thumb" /><span className="sk-lines"><span className="sk sk-line" /><span className="sk sk-line short" /></span></div>
              ))}
            </div>
          ) : !results ? (
            <div className="search-idle">
              {recent.length > 0 && (
                <section className="sr-group sr-item">
                  <h4>Recent <button type="button" className="text-btn" onClick={clearRecent}>Clear</button></h4>
                  <div className="sr-chips">{recent.map((r) => <button key={r} type="button" className="sr-chip" onClick={() => setQ(r)}>{r}</button>)}</div>
                </section>
              )}
              <section className="sr-group sr-item">
                <h4>Browse categories</h4>
                <CategoryTiles cards={HOME_CATEGORY_CARDS} catHref={catHref} onPick={pick} onSearch={setQ} />
              </section>
              <section className="sr-group">
                <h4 className="sr-item">Our stores</h4>
                <div className="sr-list">{activeStores.map((s) => <StoreRow key={s.id} s={s} onPick={() => pick(s.area)} />)}</div>
              </section>
              <section className="sr-group">
                <h4 className="sr-item">Popular right now</h4>
                <div className="sr-list">{popular.map((p) => <ProductRow key={p.id} p={p} store={bestStore(storesFor(p))} count={storesFor(p).length} onPick={() => pick(p.name)} />)}</div>
              </section>
            </div>
          ) : total === 0 ? (
            <div className="search-empty sr-item">
              <strong>No results for “{term}”</strong>
              <p className="muted">Check the spelling, or browse a category below.</p>
              <CategoryTiles cards={HOME_CATEGORY_CARDS} catHref={catHref} onPick={pick} onSearch={setQ} />
            </div>
          ) : (
            <>
              {results.stores.length > 0 && (
                <section className="sr-group"><h4 className="sr-item">Shops <span>{results.stores.length}</span></h4>
                  <div className="sr-list">{results.stores.map((s) => <StoreRow key={s.id} s={s} onPick={() => pick()} />)}</div></section>
              )}
              {results.cats.length > 0 && (
                <section className="sr-group"><h4 className="sr-item">Categories</h4>
                  <CategoryTiles cards={results.cats} catHref={catHref} onPick={() => pick()} onSearch={setQ} /></section>
              )}
              {results.products.length > 0 && (
                <section className="sr-group"><h4 className="sr-item">Products <span>{results.products.length}</span></h4>
                  <div className="sr-list">{results.products.map(({ p, at }) => <ProductRow key={p.id} p={p} store={bestStore(at)} count={at.length} onPick={() => pick()} />)}</div></section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

type CategoryCard = (typeof HOME_CATEGORY_CARDS)[number]

/** Image tiles for categories. "Mince" is a cut, not a catalogue category, so it searches for mince across products. */
function CategoryTiles({ cards, catHref, onPick, onSearch }: {
  cards: readonly CategoryCard[]; catHref: (c: string) => string; onPick: (label?: string) => void; onSearch: (q: string) => void
}) {
  return (
    <div className="sr-cats">
      {cards.map((card) => {
        const body = (<><span className="sr-cat-img"><Img src={card.image} alt="" /></span><span className="sr-cat-label">{card.label}</span></>)
        return card.category
          ? <a key={card.label} className="sr-cat sr-item" href={catHref(card.category)} onClick={() => onPick(card.label)}>{body}</a>
          : <button key={card.label} type="button" className="sr-cat sr-item" onClick={() => onSearch(card.label)}>{body}</button>
      })}
    </div>
  )
}

function StoreRow({ s, onPick }: { s: Store; onPick: () => void }) {
  return (
    <a className="sr-row sr-item" href={`#/store/${s.id}/shop`} onClick={onPick}>
      <span className="sr-thumb"><Img src={s.image} alt={s.name} /></span>
      <span className="sr-main">
        <strong>{s.area}</strong>
        <span className="muted small">⌖ {s.address}</span>
      </span>
      <span className="sr-meta">★ {(s.rating ?? 4.8).toFixed(1)}</span>
    </a>
  )
}

function ProductRow({ p, store, count, onPick }: { p: Product; store: Store; count: number; onPick: () => void }) {
  return (
    <a className="sr-row sr-item" href={`#/store/${store.id}/product/${p.id}`} onClick={onPick}>
      <span className="sr-thumb"><Img src={p.image} alt={p.name} /></span>
      <span className="sr-main">
        <strong>{p.name}</strong>
        <span className="muted small">{p.category} · at {store.area}{count > 1 ? ` +${count - 1} more` : ''}</span>
      </span>
      <span className="sr-meta">{money(p.pricePerKg)}<small>/kg</small></span>
    </a>
  )
}
