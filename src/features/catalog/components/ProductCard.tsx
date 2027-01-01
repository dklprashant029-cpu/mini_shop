import { useState } from 'react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { cn } from 'cn'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import { CompareButton } from '@/features/saved/CompareButton'
import { SaveButton } from '@/features/saved/SaveButton'
import type { Product } from '../types'
import { cardSizes, smaller } from '../details'
import { AddButton } from './AddButton'
import { Price } from './Price'
import { QuickView } from './QuickView'
import { SoldBy } from './SoldBy'
import { StockBadge } from './StockBadge'

/** `rating` is null when nobody has reviewed the product, and missing when that isn't known. The name's link is stretched over the whole card; the button sits above it. `row` puts the photo beside the words. */
export function ProductCard({ product, rating, row, onAdd }: { product: Product; row?: boolean; rating?: Rating | null; onAdd?: (id: string, quantity?: number) => void }) {
  /* The second photo is fetched only once a mouse comes near, and shown when it is complete */
  const [near, setNear] = useState(false)
  const [ready, setReady] = useState(false)
  const second = product.more_photos[0]
  return (
    <Card onPointerEnter={(e) => { if (second && e.pointerType === 'mouse') setNear(true) }} className={cn('group relative h-full gap-0 overflow-hidden p-0 transition-[box-shadow,border-color] duration-200 hover:border-input hover:shadow-lift has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-brand', row && 'flex-row items-stretch')}>
      <div className={cn('relative shrink-0 overflow-hidden bg-muted', row && 'w-28 md:w-52')}>
        <img src={product.image_path} srcSet={smaller(product.image_path)} sizes={cardSizes} alt={product.image_alt} width={400} height={300} loading="lazy" className={cn('aspect-4/3 w-full object-cover transition-transform duration-500 group-hover:scale-105', row && 'aspect-auto h-full max-h-52')} />
        {near && <img src={second} alt="" onLoad={() => setReady(true)} className={cn('absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300', ready && 'group-hover:opacity-100')} />}
      </div>
      <div className="flex min-w-0 grow flex-col gap-2 p-3 md:p-4">
        {product.brand && <p className="text-sm font-semibold text-brand wrap-anywhere">{product.brand}</p>}
        <h2 className={cn('text-base leading-snug font-bold tracking-normal wrap-anywhere', row && 'pr-12 md:text-lg')}>
          <Link to={`/product/${product.id}`} className="outline-none after:absolute after:inset-0 hover:underline">{product.name}</Link>
        </h2>
        {rating ? <RatingLine {...rating} /> : rating === null && <p className="text-sm text-muted-foreground">No reviews yet</p>}
        <SoldBy product={product} />
        <div className={cn('mt-auto grid gap-2 pt-1', row && 'md:flex md:items-center md:justify-between')}>
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 md:justify-start md:gap-x-3">
            <span className="text-lg"><Price product={product} /></span>
            <StockBadge stock={product.stock} />
          </div>
          {onAdd && (
            <AddButton className="relative w-full md:w-auto" disabled={product.stock < 1} aria-label={product.stock < 1 ? `${product.name} is sold out` : `Add to cart: ${product.name}`} onAdd={() => onAdd(product.id)}>
              {product.stock < 1 ? 'Sold out' : 'Add to cart'}
            </AddButton>
          )}
        </div>
      </div>
      <SaveButton product={product} className="absolute top-2 right-2" />
      {/* Phones have room for one button on the photo; comparing is on the product's own page */}
      <CompareButton product={product} className="absolute top-2 left-2 hidden md:inline-flex" />
      {onAdd && <QuickView product={product} rating={rating} onAdd={onAdd} className="absolute top-2 left-2 md:left-15" />}
    </Card>
  )
}
