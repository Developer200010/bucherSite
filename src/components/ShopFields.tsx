/* eslint-disable react-refresh/only-export-components */
import { useRef, useState } from 'react'
import { CATEGORIES, CATEGORY_IMAGES } from '../data'
import type { Category } from '../data'
import { Img } from './ui'

export const MAX_GALLERY = 6

export const normalizePhone = (p: string) => {
  const digits = p.replace(/\D/g, '')
  if (digits.length === 10) return `+1${digits}`
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`
  return digits.length >= 10 ? `+${digits}` : ''
}

export const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
export const HOURS = Array.from({ length: 24 }, (_, h) => h)

/** Downscale an uploaded image to a compact JPEG/PNG data URL so it fits in browser storage. */
export function compressImage(file: File, maxSize: number, keepAlpha = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Unsupported image'))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(keepAlpha ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.78))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

const isImage = (f: File) => /^image\/(png|jpe?g|webp|gif|svg\+xml)$/.test(f.type)

export function LogoPicker({ value, onChange, name }: { value?: string; onChange: (v?: string) => void; name: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const pick = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (!isImage(f)) return setError('Please choose a PNG, JPG, WEBP or SVG image.')
    setError('')
    onChange(await compressImage(f, 360, true))
  }
  return (
    <div className="logo-picker">
      <button type="button" className="logo-drop" onClick={() => input.current?.click()} aria-label="Upload shop logo"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files) }}>
        {value ? <img src={value} alt="Shop logo" /> : <span className="logo-initial">{(name.trim()[0] ?? 'S').toUpperCase()}</span>}
      </button>
      <div className="logo-picker-copy">
        <strong>Shop logo</strong>
        <span className="muted small">Square image, at least 200×200px. Optional — we'll use your initial until you add one.</span>
        <div className="row gap-sm">
          <button type="button" className="text-btn" onClick={() => input.current?.click()}>{value ? 'Replace' : 'Upload logo'}</button>
          {value && <button type="button" className="text-btn danger" onClick={() => onChange(undefined)}>Remove</button>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files); e.target.value = '' }} />
    </div>
  )
}

export function GalleryPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const add = async (files: FileList | null) => {
    if (!files?.length) return
    const list = [...files].filter(isImage)
    if (list.length < files.length) setError('Some files were skipped — only images are supported.')
    else setError('')
    const room = MAX_GALLERY - value.length
    if (room <= 0) return setError(`You can add up to ${MAX_GALLERY} images.`)
    setBusy(true)
    try {
      const urls = await Promise.all(list.slice(0, room).map((f) => compressImage(f, 1400)))
      onChange([...value, ...urls])
      if (list.length > room) setError(`Only the first ${room} image(s) were added — the limit is ${MAX_GALLERY}.`)
    } catch { setError('One of the images could not be read.') }
    setBusy(false)
  }
  const makeCover = (i: number) => onChange([value[i], ...value.filter((_, j) => j !== i)])
  return (
    <div>
      <div className="gallery-grid">
        {value.map((src, i) => (
          <figure key={i} className={`gallery-thumb ${i === 0 ? 'cover' : ''}`}>
            <img src={src} alt={`Storefront image ${i + 1}`} />
            {i === 0 && <span className="gallery-badge">Cover</span>}
            <figcaption>
              {i > 0 && <button type="button" onClick={() => makeCover(i)}>Set as cover</button>}
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove image ${i + 1}`}>Remove</button>
            </figcaption>
          </figure>
        ))}
        {value.length < MAX_GALLERY && (
          <button type="button" className="gallery-add" onClick={() => input.current?.click()} disabled={busy}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files) }}>
            <span aria-hidden>+</span>
            <strong>{busy ? 'Processing…' : 'Add images'}</strong>
            <small>Drag & drop or browse · {value.length}/{MAX_GALLERY}</small>
          </button>
        )}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
    </div>
  )
}

export function CategoryPicker({ value, onChange }: { value: Category[]; onChange: (v: Category[]) => void }) {
  const toggle = (c: Category) => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c])
  return (
    <div className="cat-picker" role="group" aria-label="Categories you sell">
      {CATEGORIES.map((c) => {
        const on = value.includes(c)
        return (
          <button key={c} type="button" className={`cat-pick ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggle(c)} data-anim>
            <Img src={CATEGORY_IMAGES[c]} alt="" />
            <span className="cat-pick-label">{c}</span>
            <span className="cat-pick-check" aria-hidden>{on ? '✓' : '+'}</span>
          </button>
        )
      })}
    </div>
  )
}
