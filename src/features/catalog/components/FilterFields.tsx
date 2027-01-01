import type { ReactNode } from 'react'
import { Field } from '@/components/Field'
import { Tick } from '@/components/Tick'
import type { Filters } from '../filters'
import { categories, devices } from '../shop-data'
import type { Product } from '../types'

const digits = (text: string) => { const found = text.replace(/\D/g, '').slice(0, 7); return found ? Number(found) : null }

/** Every filter, for the side of the page on desktop and the panel on phones. A group appears only when some product could match it. */
export function FilterFields({ products, filters: f, rated, onChange }: { products: Product[]; filters: Filters; rated: boolean; onChange: (next: Filters) => void }) {
  const flip = (name: 'category' | 'brand' | 'device', id: string) =>
    onChange({ ...f, [name]: f[name].includes(id) ? f[name].filter((x) => x !== id) : [...f[name], id] })
  const ticks = (name: 'category' | 'brand' | 'device', options: { id: string; label: string }[]) =>
    options.map(({ id, label }) => <Tick key={id} checked={f[name].includes(id)} onChange={() => flip(name, id)}>{label}</Tick>)

  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  const fits = devices.filter((d) => products.some((p) => p.works_with.includes(d.id)))
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].sort().map((b) => ({ id: b, label: b }))
  return (
    <div className="grid gap-6">
      {kinds.length > 0 && <Group title="Category">{ticks('category', kinds)}</Group>}
      {fits.length > 0 && <Group title="Works with">{ticks('device', fits)}</Group>}
      {brands.length > 0 && <Group title="Brand">{ticks('brand', brands)}</Group>}
      <Group title="Price in rupees">
        <div className="grid grid-cols-2 gap-4 pt-2">
          <Field label="From" inputMode="numeric" autoComplete="off" placeholder="0" value={f.min ?? ''} onChange={(e) => onChange({ ...f, min: digits(e.target.value) })} />
          <Field label="Up to" inputMode="numeric" autoComplete="off" placeholder="Any" value={f.max ?? ''} onChange={(e) => onChange({ ...f, max: digits(e.target.value) })} />
        </div>
      </Group>
      <Group title="More">
        <Tick checked={f.stock} onChange={() => onChange({ ...f, stock: !f.stock })}>In stock only</Tick>
        {(rated || f.stars) && <Tick checked={f.stars} onChange={() => onChange({ ...f, stars: !f.stars })}>4 stars and up</Tick>}
      </Group>
    </div>
  )
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className="min-w-0"><legend className="font-bold">{title}</legend>{children}</fieldset>
)
