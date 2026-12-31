import { Button } from '@/components/ui/button'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import type { CartLine } from '../cart'

/** The button appears once a step that handles onCheckout exists. */
export function CartSummary({ items, onCheckout }: { items: CartLine[]; onCheckout?: () => void }) {
  const total = items.reduce((sum, l) => sum + l.product.price_paisa * l.quantity, 0)
  return (
    <div className="grid gap-2">
      <p className="flex items-baseline justify-between gap-4 text-xl"><span>Estimated total</span><PriceTag paisa={total} /></p>
      {onCheckout ? (
        <Button onClick={onCheckout}>Check out</Button>
      ) : (
        <p className="text-sm text-muted-foreground">Checkout isn’t ready yet, so you can’t place an order.</p>
      )}
    </div>
  )
}
