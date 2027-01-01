import { Badge } from '@/components/ui/badge'
import { formatNpr } from '@/lib/money'
import { isDeal, percentOff } from '../details'
import type { Product } from '../types'
import { PriceTag } from './PriceTag'

/** Today's price, and what it cost before if it has come down. */
export function Price({ product }: { product: Product }) {
  const off = percentOff(product)
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <PriceTag paisa={product.price_paisa} />
      {isDeal(product) && (
        <>
          <span className="text-sm text-muted-foreground"><span className="sr-only">Before: </span><s className="tabular-nums">{formatNpr(product.was_paisa!)}</s></span>
          {off > 0 && <Badge className="bg-destructive/10 text-destructive">{off}% off</Badge>}
        </>
      )}
    </span>
  )
}
