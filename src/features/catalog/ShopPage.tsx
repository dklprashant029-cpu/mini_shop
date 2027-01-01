import { LayoutGrid, List, Scale, SlidersHorizontal, X } from 'lucide-react'
import { startTransition, useId, useOptimistic, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useCart } from '@/features/cart/cart'
import { fetchRatings } from '@/features/reviews/reviews'
import { useSaved } from '@/features/saved/saved'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { FilterFields } from './components/FilterFields'
import { ProductCard } from './components/ProductCard'
import { applyFilters, chosen, noFilters, readFilters, search, shopUrl, sorts, type Filters, type Sort } from './filters'
import { useProducts, WhenLoaded } from './products'
import { categories, labelOf } from './shop-data'

export function ShopPage() {
  const [query] = useSearchParams()
  const f = readFilters(query)
  const title = f.q ? `Results for “${f.q}”` : f.category.length === 1 ? labelOf(categories, f.category[0]) : 'All products'
  useTitle(title)
  return (
    <>
      <h1 className="text-2xl leading-tight wrap-anywhere lg:text-4xl">{title}</h1>
      <WhenLoaded><Results filters={f} /></WhenLoaded>
    </>
  )
}

function Results({ filters }: { filters: Filters }) {
  /* The router changes the address a moment later. Without this, ticks spring back and fast typing in the price boxes is lost */
  const [f, show] = useOptimistic(filters)
  const { products } = useProducts()
  const { add } = useCart()
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const { compared } = useSaved()
  const go = useNavigate()
  const sortId = useId()
  const status = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)

  const found = applyFilters(products, f, ratings)
  const near = f.q !== '' && search(products, f.q).near
  const chips = chosen(f)
  /* Replaces the address, so Back leaves the page instead of undoing one tick at a time */
  const change = (next: Filters) => startTransition(() => { show(next); go(shopUrl(next), { replace: true }) })
  /* The button that was pressed disappears, so keyboard users continue from the number of products */
  const drop = (next: Filters) => { change(next); status.current?.focus({ preventScroll: true }) }
  const clear = () => drop({ ...noFilters, sort: f.sort, list: f.list })
  const count = `${found.length} ${found.length === 1 ? 'product' : 'products'}`
  const fields = <FilterFields products={products} filters={f} ratings={ratings} rated={!!ratings && Object.keys(ratings).length > 0} onChange={change} />

  if (products.length === 0) return <p className="mt-6">There is nothing in the shop right now. Please check back later.</p>
  return (
    <div className="mt-6 grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button><SlidersHorizontal aria-hidden="true" />Filter{chips.length > 0 && ` (${chips.length})`}</Button>
          </SheetTrigger>
          <SheetContent side="left" overlayClassName="bg-foreground/40 duration-300 dark:bg-background/70" className="w-[calc(100%-3rem)] gap-0 bg-card data-[state=open]:duration-300 sm:max-w-sm">
            <SheetHeader className="border-b pr-16">
              <SheetTitle className="text-2xl">Filters</SheetTitle>
              <SheetDescription role="status">{count}</SheetDescription>
            </SheetHeader>
            <div className="grow overflow-y-auto overscroll-contain p-4">{fields}</div>
            <SheetFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
              <SheetClose asChild><Button>Show {count}</Button></SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <p ref={status} role="status" tabIndex={-1} className="mr-auto font-bold outline-none">{count}</p>
        {compared.length > 0 && <Button asChild variant="outline"><Link to="/compare"><Scale aria-hidden="true" />Compare ({compared.length})</Link></Button>}
        <div role="group" aria-label="Layout" className="flex rounded-md border bg-card">
          <Button variant="ghost" size="icon" className="aria-pressed:bg-muted aria-pressed:text-brand" aria-label="Grid" aria-pressed={!f.list} onClick={() => change({ ...f, list: false })}><LayoutGrid aria-hidden="true" /></Button>
          <Button variant="ghost" size="icon" className="aria-pressed:bg-muted aria-pressed:text-brand" aria-label="List" aria-pressed={f.list} onClick={() => change({ ...f, list: true })}><List aria-hidden="true" /></Button>
        </div>
        <div className="flex w-full items-center gap-2 md:w-auto">
          <label htmlFor={sortId} className="shrink-0">Sort by</label>
          <NativeSelect id={sortId} value={f.sort} onChange={(e) => change({ ...f, sort: e.target.value as Sort })}>
            {Object.entries(sorts).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </NativeSelect>
        </div>
      </div>
      {chips.length > 0 && (
        <div role="group" aria-label="Chosen filters" className="flex flex-wrap items-center gap-2">
          {chips.map(({ label, rest }) => (
            <Button key={label} variant="outline" className="max-w-full rounded-full whitespace-normal" aria-label={`Remove filter: ${label}`} onClick={() => drop(rest)}>
              <span className="min-w-0 wrap-anywhere">{label}</span><X aria-hidden="true" />
            </Button>
          ))}
          <Button variant="ghost" className="text-brand" onClick={clear}>Clear all</Button>
        </div>
      )}
      {near && found.length > 0 && <p>Nothing is called “{f.q}”. These are the closest we have.</p>}
      {found.length === 0 ? <Nothing filters={f} onClear={clear} /> : (
        <ul className={f.list ? 'grid gap-4' : 'grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4'}>
          {found.map((p) => (
            <li key={p.id} className="min-w-0"><ProductCard product={p} row={f.list} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Nothing({ filters, onClear }: { filters: Filters; onClear: () => void }) {
  const { products } = useProducts()
  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  return (
    <div className="grid justify-items-start gap-4 rounded-lg border bg-muted p-6">
      <h2 className="text-2xl">Nothing matches that</h2>
      <p>{filters.q ? 'Try a shorter or more general word, such as “cable”.' : 'Try taking away a filter or widening the price.'}</p>
      <Button onClick={onClear}>Show everything</Button>
      {kinds.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-4">Or look in:
          {kinds.map((c) => <Link key={c.id} to={shopUrl({ category: [c.id] })} className="inline-flex min-h-11 min-w-11 items-center text-brand underline underline-offset-4">{c.label}</Link>)}
        </p>
      )}
    </div>
  )
}
