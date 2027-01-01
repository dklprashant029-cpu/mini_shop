import { AskFirst } from '@/components/AskFirst'
import { orderNumber } from '@/features/orders/orders'
import { formatNpr } from '@/lib/money'
import { finishOrder, type SoldOrder } from './sales'

/** The two ways a cash order ends. Neither can be undone, so both ask first. */
export function FinishOrder({ order, ours, onDone }: { order: SoldOrder; ours: boolean; onDone: (message: string) => void }) {
  const number = orderNumber(order)
  const cash = formatNpr(order.items.reduce((sum, i) => sum + i.unit_price_paisa * i.quantity, 0))
  return (
    <div className="flex flex-wrap gap-2">
      <AskFirst button="Delivered, cash received" name={`Order ${number} is delivered and the cash received`} title={`Did you deliver order ${number}?`} yes="Yes, I have the cash"
        text={`Only say yes once the customer has the items and you have ${cash} in cash.`}
        act={() => finishOrder(order, ours, 'delivered')} onDone={() => onDone(`Order ${number} delivered`)} />
      <AskFirst outline button="Cancel" name={`Cancel order ${number}`} title={`Cancel order ${number}?`} yes="Cancel this order"
        text="Your items go back in stock, and the customer sees that they were cancelled. Call the customer first, so they know why."
        act={() => finishOrder(order, ours, 'cancelled')} onDone={() => onDone(`Order ${number} cancelled`)} />
    </div>
  )
}
