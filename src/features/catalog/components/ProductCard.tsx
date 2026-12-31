import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import type { Product } from '../types'
import { PriceTag } from './PriceTag'
import { StockBadge } from './StockBadge'

/** `rating` is null when nobody has reviewed the product, and missing when that isn't known. The name's link is stretched over the whole card; the button sits above it. */
export function ProductCard({ product, rating, onAdd }: { product: Product; rating?: Rating | null; onAdd?: (id: string) => void }) {
  return (
    <Card className="relative h-full gap-0 overflow-hidden py-0 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary">
      <img src={product.image_path} alt={product.image_alt} width={400} height={300} className="aspect-4/3 w-full object-cover" />
      <div className="flex grow flex-col gap-4 p-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-bold wrap-anywhere">
            <Link to={`/product/${product.id}`} className="outline-none after:absolute after:inset-0 hover:underline">{product.name}</Link>
          </h2>
          <StockBadge stock={product.stock} />
        </div>
        {rating ? <RatingLine {...rating} /> : rating === null && <p className="text-sm text-muted-foreground">No reviews yet</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <PriceTag paisa={product.price_paisa} />
          {onAdd && (
            <Button className="relative" disabled={product.stock < 1} aria-label={product.stock < 1 ? `${product.name} is sold out` : `Add to cart: ${product.name}`} onClick={() => onAdd(product.id)}>
              {product.stock < 1 ? 'Sold out' : 'Add to cart'}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
