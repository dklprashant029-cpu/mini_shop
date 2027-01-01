import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { thumb } from '@/features/catalog/details'
import { useCart } from '../cart'
import { QuantityStepper } from './QuantityStepper'

/** Everything in the cart, for the drawer and the cart page. `added` is pointed out; `onRemove` moves the focus, because the button is gone. */
export function CartLines({ added, links, onRemove, className }: { added?: string | null; links?: boolean; onRemove: () => void; className?: string }) {
  const { lines, setQuantity, remove } = useCart()
  return (
    <ul aria-label="In your cart" className={className}>
      {lines.map(({ product, quantity }) => (
        <li key={product.id} className={cn('flex gap-4 border-b py-4 last:border-b-0', product.id === added && '-mx-4 bg-brand/10 px-4')}>
          <img src={thumb(product.image_path)} alt="" width={80} height={80} className={cn('size-20 shrink-0 rounded-md border bg-muted object-cover', links && 'md:h-24 md:w-32')} />
          <div className="grid min-w-0 grow gap-2">
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
              <h3 className="min-w-0 font-bold wrap-anywhere">{links ? <Link to={`/product/${product.id}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{product.name}</Link> : product.name}</h3>
              <PriceTag paisa={product.price_paisa * quantity} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <QuantityStepper value={quantity} max={product.stock} onChange={(next) => setQuantity(product.id, next)} />
              <Button variant="ghost" aria-label={`Remove ${product.name}`} onClick={() => { remove(product.id); onRemove() }}>Remove</Button>
            </div>
            {quantity >= product.stock && <p className="text-sm text-muted-foreground">That’s all we have in stock.</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
