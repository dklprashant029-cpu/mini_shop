import { useState, type ReactNode } from 'react'
import { Field } from '@/components/Field'
import { Tick } from '@/components/Tick'
import type { Rating } from '@/features/reviews/reviews'
import { formatNpr } from '@/lib/money'
import { isDeal } from '../details'
import { applyFilters, specChoices, type Filters } from '../filters'
import { categories, devices } from '../shop-data'
import type { Product } from '../types'

const digits = (text: string) => { const found = text.replace(/\D/g, '').slice(0, 7); return found ? Number(found) : null }

/** Every filter, for the panel that the Filter button opens. A group appears only when some product could match it. */
export function FilterFields({ products, filters: f, ratings, rated, onChange }: { products: Product[]; filters: Filters; ratings?: Record<string, Rating>; rated: boolean; onChange: (next: Filters) => void }) {
  const flip = (name: 'category' | 'brand' | 'device' | 'spec', id: string) =>
    onChange({ ...f, [name]: f[name].includes(id) ? f[name].filter((x) => x !== id) : [...f[name], id] })
  const ticks = (name: 'category' | 'brand' | 'device' | 'spec', options: { id: string; label: string }[]) =>
    options.map(({ id, label }) => (
      <Tick key={id} checked={f[name].includes(id)} onChange={() => flip(name, id)}>
        {label} <span className="text-sm text-muted-foreground">({applyFilters(products, { ...f, [name]: name === 'spec' ? [...f.spec.filter((s) => !s.startsWith(id.slice(0, id.indexOf(': ') + 2))), id] : [id] }, ratings).length})</span>
      </Tick>
    ))

  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  const fits = devices.filter((d) => products.some((p) => p.works_with.includes(d.id)))
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].sort().map((b) => ({ id: b, label: b }))
  return (
    <div className="grid gap-6">
      {kinds.length > 0 && <Group title="Category">{ticks('category', kinds)}</Group>}
      {fits.length > 0 && <Group title="Works with">{ticks('device', fits)}</Group>}
      {brands.length > 0 && <Group title="Brand">{ticks('brand', brands)}</Group>}
      {specChoices(products).map(({ name, values }) => <Group key={name} title={name}>{ticks('spec', values.map((v) => ({ id: `${name}: ${v}`, label: v })))}</Group>)}
      <Group title="Price in rupees">
        <PriceSlider products={products} filters={f} onChange={onChange} />
        <div className="grid grid-cols-2 gap-4 pt-2">
          <Field label="From" inputMode="numeric" autoComplete="off" placeholder="0" value={f.min ?? ''} onChange={(e) => onChange({ ...f, min: digits(e.target.value) })} />
          <Field label="Up to" inputMode="numeric" autoComplete="off" placeholder="Any" value={f.max ?? ''} onChange={(e) => onChange({ ...f, max: digits(e.target.value) })} />
        </div>
      </Group>
      <Group title="More">
        <Tick checked={f.stock} onChange={() => onChange({ ...f, stock: !f.stock })}>In stock only</Tick>
        {(f.deal || products.some(isDeal)) && <Tick checked={f.deal} onChange={() => onChange({ ...f, deal: !f.deal })}>Price drops only</Tick>}
        {(rated || f.stars) && <Tick checked={f.stars} onChange={() => onChange({ ...f, stars: !f.stars })}>4 stars and up</Tick>}
      </Group>
    </div>
  )
}

/** Two handles on one line. The address changes when a handle is let go, not at every step of the way. */
function PriceSlider({ products, filters: f, onChange }: { products: Product[]; filters: Filters; onChange: (next: Filters) => void }) {
  const step = 100
  const prices = products.map((p) => p.price_paisa / 100)
  const low = Math.floor(Math.min(...prices) / step) * step
  const high = Math.ceil(Math.max(...prices) / step) * step
  const fit = (n: number) => Math.min(Math.max(n, low), high)
  const [from, setFrom] = useState(fit(f.min ?? low))
  const [to, setTo] = useState(fit(f.max ?? high))
  /* The boxes below or Clear all changed the price: follow it. Each on its own, so the other handle can already be moving */
  const [wasMin, setWasMin] = useState(f.min)
  const [wasMax, setWasMax] = useState(f.max)
  if (wasMin !== f.min) { setWasMin(f.min); setFrom(fit(f.min ?? low)) }
  if (wasMax !== f.max) { setWasMax(f.max); setTo(fit(f.max ?? high)) }
  if (low >= high) return null
  const done = () => {
    const min = from <= low ? null : from
    const max = to >= high ? null : to
    if (min !== f.min || max !== f.max) onChange({ ...f, min, max })
  }
  const at = (n: number) => ((n - low) / (high - low)) * 100
  const words = (n: number) => formatNpr(n * 100).replace(/\.00$/, '')
  const handle = { type: 'range', min: low, max: high, step, onPointerUp: done, onKeyUp: done, onBlur: done, className: 'range absolute inset-0 h-11 w-full' }
  return (
    <div className="pt-2">
      <p className="text-sm">{words(from)} to {words(to)}</p>
      <div className="relative h-11">
        <div aria-hidden="true" className="absolute inset-x-0 top-5 h-1 rounded-full bg-border"><div className="absolute inset-y-0 rounded-full bg-primary" style={{ left: `${at(from)}%`, right: `${100 - at(to)}%` }} /></div>
        {/* When both are at the top, the lower handle must stay within reach */}
        <input {...handle} aria-label="Lowest price" aria-valuetext={words(from)} value={from} style={{ zIndex: at(from) > 50 ? 2 : 1 }} onChange={(e) => setFrom(Math.min(Number(e.target.value), to))} />
        <input {...handle} aria-label="Highest price" aria-valuetext={words(to)} value={to} style={{ zIndex: 1 }} onChange={(e) => setTo(Math.max(Number(e.target.value), from))} />
      </div>
    </div>
  )
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0"><legend className="font-bold">{title}</legend>{children}</fieldset>
)
