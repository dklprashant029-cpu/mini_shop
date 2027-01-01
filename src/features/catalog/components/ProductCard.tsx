import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { cn } from 'cn'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import { SaveButton } from '@/features/saved/SaveButton'
import type { Product } from '../types'
import { PriceTag } from './PriceTag'
import { SoldBy } from './SoldBy'
import { StockBadge } from './StockBadge'

/** `rating` is null when nobody has reviewed the product, and missing when that isn't known. The name's link is stretched over the whole card; the button sits above it. `row` puts the photo beside the words. */
export function ProductCard({ product, rating, row, onAdd }: { product: Product; row?: boolean; rating?: Rating | null; onAdd?: (id: string) => void }) {
  return (
    <Card className={cn('group relative h-full gap-0 p-2 transition-[translate,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand', row && 'flex-row items-start')}>
      <img src={product.image_path} alt={product.image_alt} width={400} height={300} className={cn('aspect-4/3 w-full rounded-md bg-muted object-cover', row && 'aspect-square w-24 shrink-0 md:aspect-4/3 md:w-52')} />
      <div className={cn('flex min-w-0 grow flex-col gap-4 p-3 pt-4', row && 'gap-2 self-stretch pt-2')}>
        <div className={cn('flex items-start justify-between gap-4', row && 'flex-wrap gap-2')}>
          <h2 className="text-xl leading-snug wrap-anywhere">
            <Link to={`/product/${product.id}`} className="outline-none after:absolute after:inset-0 hover:underline">{product.name}</Link>
          </h2>
          <StockBadge stock={product.stock} />
        </div>
        <div className="grid gap-1">
          <SoldBy product={product} />
          {rating ? <RatingLine {...rating} /> : rating === null && <p className="text-sm text-muted-foreground">No reviews yet</p>}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <span className="text-lg"><PriceTag paisa={product.price_paisa} /></span>
          {onAdd && (
            <Button className="relative" disabled={product.stock < 1} aria-label={product.stock < 1 ? `${product.name} is sold out` : `Add to cart: ${product.name}`} onClick={() => onAdd(product.id)}>
              {product.stock < 1 ? 'Sold out' : 'Add to cart'}
            </Button>
          )}
        </div>
      </div>
      <SaveButton product={product} className={cn('absolute', row ? 'right-5 bottom-5 md:top-3 md:right-auto md:bottom-auto md:left-3' : 'top-3 left-3')} />
    </Card>
  )
}
