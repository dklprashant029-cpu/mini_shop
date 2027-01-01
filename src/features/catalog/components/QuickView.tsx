import { Eye, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import { specsOf } from '../details'
import type { Product } from '../types'
import { Price } from './Price'
import { SoldBy } from './SoldBy'
import { StockBadge } from './StockBadge'

/** A look at a product without leaving the list. Only where there is room: on phones the product's page is as quick. */
export function QuickView({ product, rating, onAdd, className }: { product: Product; rating?: Rating | null; onAdd: (id: string) => void; className?: string }) {
  const specs = specsOf(product).slice(0, 4)
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild><Button variant="outline" size="icon" aria-label={`Quick view: ${product.name}`} className={className}><Eye aria-hidden="true" /></Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-in bg-foreground/40 fade-in dark:bg-background/70" />
        <Dialog.Content aria-describedby={undefined} className="fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl -translate-1/2 animate-in gap-6 overflow-y-auto rounded-lg border bg-card p-6 shadow-lift outline-none fade-in zoom-in-95 md:grid-cols-2">
          <img src={product.image_path} alt={product.image_alt} width={400} height={300} className="aspect-4/3 w-full rounded-md bg-muted object-cover" />
          <div className="flex min-w-0 flex-col items-start gap-3">
            {product.brand && <p className="pr-12 text-sm font-semibold text-brand wrap-anywhere">{product.brand}</p>}
            <Dialog.Title className="pr-12 text-2xl leading-tight wrap-anywhere">{product.name}</Dialog.Title>
            {rating && <RatingLine {...rating} />}
            <span className="text-xl"><Price product={product} /></span>
            <StockBadge stock={product.stock} />
            <SoldBy product={product} />
            <p className="line-clamp-4 text-muted-foreground wrap-anywhere">{product.description}</p>
            {specs.length > 0 && <ul className="text-sm">{specs.map(([name, value]) => <li key={name} className="wrap-anywhere"><span className="text-muted-foreground">{name}:</span> {value}</li>)}</ul>}
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <Dialog.Close asChild><Button disabled={product.stock < 1} onClick={() => onAdd(product.id)}>{product.stock < 1 ? 'Sold out' : 'Add to cart'}</Button></Dialog.Close>
              <Button asChild variant="outline"><Link to={`/product/${product.id}`}>See all details</Link></Button>
            </div>
          </div>
          <Dialog.Close asChild><Button variant="outline" size="icon" aria-label="Close" className="absolute top-4 right-4"><X aria-hidden="true" /></Button></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
