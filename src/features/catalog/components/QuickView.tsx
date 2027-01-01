import { Eye, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { QuantityStepper } from '@/features/cart/components/QuantityStepper'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import { specsOf, variantsOf } from '../details'
import { useProducts } from '../products'
import type { Product } from '../types'
import { Gallery } from './Gallery'
import { Price } from './Price'
import { SoldBy } from './SoldBy'
import { StockBadge } from './StockBadge'

type Props = { product: Product; rating?: Rating | null; onAdd: (id: string, quantity?: number) => void }

/** A look at a product without leaving the list: a window, or a sheet from the bottom on phones. */
export function QuickView({ className, onAdd, ...rest }: Props & { className?: string }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const chosen = useRef<[string, number] | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button ref={trigger} variant="outline" size="icon" aria-label={`Quick view: ${rest.product.name}`} className={className}><Eye aria-hidden="true" /></Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-background/70" />
        <Dialog.Content aria-describedby={undefined}
          /* The cart opens once this window is gone, so the focus can come back to where it was */
          onCloseAutoFocus={(e) => { e.preventDefault(); trigger.current?.focus(); if (chosen.current) onAdd(...chosen.current); chosen.current = null }}
          className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-lg border bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lift outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:fade-in-0 max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:slide-in-from-bottom md:inset-auto md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-2rem)] md:w-[calc(100%-2rem)] md:max-w-4xl md:-translate-1/2 md:rounded-lg md:p-6 md:data-[state=open]:zoom-in-95">
          <Inside {...rest} onAdd={(id, n = 1) => { chosen.current = [id, n]; setOpen(false) }} />
          <Dialog.Close asChild><Button variant="outline" size="icon" aria-label="Close" className="absolute top-4 right-4 z-10"><X aria-hidden="true" /></Button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Starts afresh each time the window opens. Another choice, such as a colour, is shown in place. */
function Inside({ product: first, rating, onAdd }: Props) {
  const { products } = useProducts()
  const { lines } = useCart()
  const [id, setId] = useState(first.id)
  const [wanted, setWanted] = useState(1)
  const product = products.find((p) => p.id === id) ?? first
  const choices = variantsOf(product, products)
  const specs = specsOf(product).slice(0, 4)
  const left = product.stock - (lines.find((l) => l.product.id === product.id)?.quantity ?? 0)
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-6">
      <Gallery key={product.id} product={product} still />
      <div className="flex min-w-0 flex-col items-start gap-3">
        {product.brand && <p className="text-sm font-semibold text-brand wrap-anywhere md:pr-12">{product.brand}</p>}
        <Dialog.Title className="text-2xl leading-tight wrap-anywhere md:pr-12">{product.name}</Dialog.Title>
        {rating && product === first && <RatingLine {...rating} />}
        <span className="text-xl"><Price product={product} /></span>
        <StockBadge stock={product.stock} />
        <SoldBy product={product} />
        <p className="line-clamp-3 text-muted-foreground wrap-anywhere">{product.description}</p>
        {specs.length > 0 && <ul className="text-sm">{specs.map(([name, value]) => <li key={name} className="wrap-anywhere"><span className="text-muted-foreground">{name}:</span> {value}</li>)}</ul>}
        {choices.length > 1 && (
          <div role="group" aria-label={product.variant_group} className="flex flex-wrap gap-2">
            {choices.map((p) => <Button key={p.id} variant="outline" aria-pressed={p.id === product.id} className="aria-pressed:border-brand aria-pressed:bg-brand/10 aria-pressed:text-brand" onClick={() => { setId(p.id); setWanted(1) }}>{p.variant_name}{p.stock < 1 && <span className="font-normal text-muted-foreground">sold out</span>}</Button>)}
          </div>
        )}
        {left > 0 && <QuantityStepper value={Math.min(wanted, left)} max={left} onChange={setWanted} />}
        {product.stock > 0 && left < 1 && <p className="text-muted-foreground">All {product.stock} we have are in your cart.</p>}
        <div className="flex w-full flex-wrap gap-2 pt-1">
          <Button className="grow md:grow-0" disabled={left < 1} onClick={() => onAdd(product.id, Math.min(wanted, left))}>{product.stock < 1 ? 'Sold out' : 'Add to cart'}</Button>
          <Button asChild variant="outline" className="grow md:grow-0"><Link to={`/product/${product.id}`}>See all details</Link></Button>
        </div>
      </div>
    </div>
  )
}
