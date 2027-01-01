import { AskFirst } from '@/components/AskFirst'
import { call } from '@/features/seller/shops'
import { orderNumber, type Order } from '../orders'

/** For the customer, until every part of a cash order has been sent, delivered or cancelled. */
export function CancelOrder({ order, onDone }: { order: Order; onDone: () => void }) {
  const some = order.order_items.some((i) => i.state === 'delivered' || (i.state === 'open' && i.sent_at))
  return (
    <AskFirst outline button={some ? 'Cancel the rest' : 'Cancel order'} title={`Cancel order ${orderNumber(order)}?`} yes="Yes, cancel it" no="Keep it"
      text={`${some ? 'Items on their way or delivered stay in your order. The others won’t be sent.' : 'Nothing will be sent, and you won’t pay anything.'} This can’t be undone, but you can order again.`}
      act={() => call('cancel_order', { unwanted: order.id }, 'The order couldn’t be cancelled. Please try again.')} onDone={onDone} />
  )
}
