import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { SelectField } from '@/components/Field'
import { Tick } from '@/components/Tick'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { Price } from '@/features/catalog/components/Price'
import { SoldBy } from '@/features/catalog/components/SoldBy'
import { StockBadge } from '@/features/catalog/components/StockBadge'
import { specOf, specsOf } from '@/features/catalog/details'
import { pick, useProducts, WhenLoaded } from '@/features/catalog/products'
import { categories, devices, labelOf } from '@/features/catalog/shop-data'
import type { Product } from '@/features/catalog/types'
import { RatingLine } from '@/features/reviews/components/Stars'
import { fetchRatings, type Rating } from '@/features/reviews/reviews'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { compareMost, useSaved } from './saved'

/** `same` is compared to find the differences; `show` is what people see. An empty `same` means the shop doesn't know. */
type Row = { name: string; same: (p: Product) => string; show?: (p: Product) => ReactNode }

/** Each specification that one of the products has, once. */
const specNames = (list: Product[]) => [...new Map(list.flatMap((p) => specsOf(p).map(([name]) => [name.toLowerCase(), name] as const))).values()]

const rowsFor = (list: Product[], ratings?: Record<string, Rating>): Row[] => [
  { name: 'Price', same: (p) => String(p.price_paisa), show: (p) => <Price product={p} /> },
  { name: 'Availability', same: (p) => (p.stock < 1 ? 'Sold out' : 'In stock'), show: (p) => <StockBadge stock={p.stock} /> },
  { name: 'Customer rating', same: (p) => ratings?.[p.id]?.average.toFixed(1) ?? '', show: (p) => <RatingLine {...ratings![p.id]} /> },
  { name: 'Brand', same: (p) => p.brand },
  { name: 'Category', same: (p) => labelOf(categories, p.category) },
  { name: 'Works with', same: (p) => devices.filter((d) => p.works_with.includes(d.id)).map((d) => d.label).join(', ') },
  ...specNames(list).map((name) => ({ name, same: (p: Product) => specOf(p, name) })),
  { name: 'Warranty', same: (p) => p.warranty },
  { name: 'Sold by', same: (p) => p.shop_id ?? 'us', show: (p) => <SoldBy product={p} /> },
]

export function ComparePage() {
  useTitle('Compare products')
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-4xl">Compare products</h1>
      <WhenLoaded><Comparison /></WhenLoaded>
    </>
  )
}

function Comparison() {
  const { products } = useProducts()
  const { compared, compare } = useSaved()
  const { add } = useCart()
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const [only, setOnly] = useState(false)
  const list = pick(products, compared)
  const known = rowsFor(list, ratings).filter((r) => list.some((p) => r.same(p)))
  const differs = (r: Row) => new Set(list.map(r.same)).size > 1
  const rows = only ? known.filter(differs) : known
  const cell = (r: Row, p: Product) => (r.same(p) ? r.show?.(p) ?? r.same(p) : <span className="text-muted-foreground">Not stated</span>)
  const rest = products.filter((p) => !compared.includes(p.id))

  const chooser = list.length < compareMost && rest.length > 0 && (
    <div className="max-w-sm">
      <SelectField label={list.length === 0 ? 'Choose a product' : 'Add another product'} value="" onChange={(e) => { const p = products.find((x) => x.id === e.target.value); if (p) compare(p.id, p.name) }}>
        <option value="" disabled>Choose…</option>
        {rest.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </SelectField>
    </div>
  )
  const buy = (p: Product) => (
    <Button className="w-full" disabled={p.stock < 1} aria-label={p.stock < 1 ? `${p.name} is sold out` : `Add to cart: ${p.name}`} onClick={() => add(p.id)}>{p.stock < 1 ? 'Sold out' : 'Add to cart'}</Button>
  )
  const drop = (p: Product) => (
    <Button variant="outline" size="icon" className="absolute top-2 right-2" aria-label={`Remove from the comparison: ${p.name}`} onClick={() => compare(p.id, p.name)}><X aria-hidden="true" /></Button>
  )
  const name = (p: Product) => <Link to={`/product/${p.id}`} className="inline-flex min-h-11 items-center font-bold wrap-anywhere underline-offset-4 hover:underline">{p.name}</Link>

  return (
    <div className="mt-2 grid gap-6">
      <p className="text-muted-foreground">{list.length < 2 ? `Choose two to ${compareMost} products to see them side by side.` : 'Rows marked “Different” are where the products are not the same.'}</p>
      {chooser}
      {list.length > 0 && (
        <>
          {list.length > 1 && <Tick checked={only} onChange={() => setOnly(!only)}>Show only the differences</Tick>}
          {/* Phones: the products in pairs, then one block for each fact, so nothing needs scrolling sideways */}
          <ul aria-label="Products compared" className="grid grid-cols-2 gap-2 md:hidden">
            {list.map((p) => (
              <li key={p.id} className="relative flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
                <img src={p.image_path} alt={p.image_alt} width={400} height={300} className="aspect-4/3 w-full bg-muted object-cover" />{drop(p)}
                <div className="flex grow flex-col justify-between gap-2 p-3">{name(p)}{buy(p)}</div>
              </li>
            ))}
          </ul>
          <div className="grid gap-4 md:hidden">
            {rows.map((r) => (
              <section key={r.name} className={`rounded-lg border p-4 ${list.length > 1 && differs(r) ? 'bg-brand/10' : 'bg-card'}`}>
                <h2 className="text-base">{r.name}{list.length > 1 && differs(r) && <Mark />}</h2>
                <dl className="mt-2 grid gap-2">
                  {list.map((p) => <div key={p.id} className="grid grid-cols-2 gap-2"><dt className="text-sm wrap-anywhere">{p.name}</dt><dd className="min-w-0 wrap-anywhere">{cell(r, p)}</dd></div>)}
                </dl>
              </section>
            ))}
          </div>
          <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
            <table className="w-full table-fixed border-collapse text-left">
              <caption className="sr-only">The chosen products side by side</caption>
              <thead>
                <tr>
                  <td className="w-36 lg:w-48" />
                  {list.map((p) => (
                    <th key={p.id} scope="col" className="relative border-l p-3 align-top font-normal">
                      <img src={p.image_path} alt="" width={400} height={300} className="aspect-4/3 w-full rounded-md bg-muted object-cover" />{drop(p)}
                      {name(p)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.name} className={`border-t ${list.length > 1 && differs(r) ? 'bg-brand/10' : ''}`}>
                    <th scope="row" className="p-3 align-top font-bold">{r.name}{list.length > 1 && differs(r) && <Mark />}</th>
                    {list.map((p) => <td key={p.id} className="border-l p-3 align-top wrap-anywhere">{cell(r, p)}</td>)}
                  </tr>
                ))}
                <tr className="border-t"><td />{list.map((p) => <td key={p.id} className="border-l p-3">{buy(p)}</td>)}</tr>
              </tbody>
            </table>
          </div>
          {only && rows.length === 0 && <p>These products are the same in everything the shop knows about them.</p>}
        </>
      )}
      <Button asChild variant="outline" className="justify-self-start"><Link to="/shop">Browse products</Link></Button>
    </div>
  )
}

const Mark = () => <span className="block text-sm font-semibold text-brand">Different</span>
