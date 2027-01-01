import { AskFirst } from '@/components/AskFirst'
import { orderNumber } from '@/features/orders/orders'
import { formatNpr } from '@/lib/money'
import { finishOrder, sendOrder, type SoldOrder } from './sales'

/** Sending a cash order, and the two ways it ends. None can be undone, so all ask first. */
export function FinishOrder({ order, ours, onDone }: { order: SoldOrder; ours: boolean; onDone: (message: string) => void }) {
  const number = orderNumber(order)
  const cash = formatNpr(order.items.reduce((sum, i) => sum + i.unit_price_paisa * i.quantity, 0))
  return (
    <div className="flex flex-wrap gap-2">
      {!order.sent && (
        <AskFirst button="Mark as sent" name={`Mark order ${number} as sent`} title={`Is order ${number} on its way?`} yes="Yes, it’s on its way"
          text="The customer sees that it’s on the way and can’t cancel it any more."
          act={() => sendOrder(order, ours)} onDone={() => onDone(`Order ${number} marked as sent`)} />
      )}
      <AskFirst outline={!order.sent} button="Delivered, cash received" name={`Order ${number} is delivered and the cash received`} title={`Did you deliver order ${number}?`} yes="Yes, I have the cash"
        text={`Only say yes once the customer has the items and you have ${cash} in cash.`}
        act={() => finishOrder(order, ours, 'delivered')} onDone={() => onDone(`Order ${number} delivered`)} />
      <AskFirst outline button="Cancel" name={`Cancel order ${number}`} title={`Cancel order ${number}?`} yes="Cancel this order"
        text="Your items go back in stock, and the customer sees that they were cancelled. Call the customer first, so they know why."
        act={() => finishOrder(order, ours, 'cancelled')} onDone={() => onDone(`Order ${number} cancelled`)} />
    </div>
  )
}
