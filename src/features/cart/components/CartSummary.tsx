import { Button } from '@/components/ui/button'
import type { CartLine } from '../cart'
import { Totals } from './Totals'

/** The button appears once a step that handles onCheckout exists. */
export function CartSummary({ items, offline, onCheckout }: { items: CartLine[]; offline?: boolean; onCheckout?: () => void }) {
  return (
    <div className="grid gap-2">
      <Totals items={items} label="Estimated total" />
      {onCheckout ? (
        <>
          <Button disabled={offline} onClick={onCheckout}>Check out</Button>
          {offline && <p className="text-sm text-muted-foreground">You can check out when you’re back online.</p>}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Checkout isn’t ready yet, so you can’t place an order.</p>
      )}
    </div>
  )
}
