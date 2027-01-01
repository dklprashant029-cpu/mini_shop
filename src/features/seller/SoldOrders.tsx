import { useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { orderDate, orderNumber } from '@/features/orders/orders'
import { AnswerReturn } from './AnswerReturn'
import { FinishOrder } from './FinishOrder'
import type { SoldOrder } from './sales'
import { useWaiting } from './waiting'

const says = { open: 'Collect the cash when you deliver.', delivered: 'Delivered, and paid in cash.', cancelled: 'Cancelled by the shop.', paid: 'Already paid online.' }
const tint = { open: 'font-semibold text-warning', delivered: 'font-semibold text-success', cancelled: 'font-semibold text-destructive', paid: 'font-semibold text-success' }

/** Orders to send, with who they go to. Unfinished ones come first. `ours` is for the admin's own products. */
export function SoldOrders({ orders, ours = false, onDone }: { orders: SoldOrder[]; ours?: boolean; onDone: (message: string) => void }) {
  const { refresh } = useWaiting()
  /* The list loads again after an order is finished, so the number on the menu follows it */
  useEffect(refresh, [orders, refresh])
  if (orders.length === 0) return <p>No orders yet. They’ll appear here with the address to send them to.</p>
  return (
    <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
      {orders.map((o) => (
        <li key={o.id} className="min-w-0">
          <Card className="grid gap-4 p-4 md:p-6">
            <div>
              <h3 className="font-bold">Order {orderNumber(o)}</h3>
              <p className="text-sm text-muted-foreground">Ordered <time dateTime={o.created_at}>{orderDate(o)}</time></p>
            </div>
            <p className={tint[o.cash ? o.state : 'paid']}>{o.by_customer ? 'Cancelled by the customer. Don’t send it.' : o.cash && o.state === 'open' && o.sent ? 'On the way. Collect the cash when you deliver.' : says[o.cash ? o.state : 'paid']}</p>
            {o.needs_review && <p className="text-warning">Wait before sending this. Something in this order sold out before it was paid for, so it has to be sorted out first.</p>}
            <ul className="grid gap-2">
              {o.items.map((i) => (
                <li key={i.id}>
                  <div className="flex flex-wrap justify-between gap-x-4">
                    <span className="min-w-0 wrap-anywhere">{i.quantity} × {i.product_name}</span>
                    <PriceTag paisa={i.unit_price_paisa * i.quantity} />
                  </div>
                  <AnswerReturn item={i} ours={ours} onDone={onDone} />
                </li>
              ))}
            </ul>
            <div className="border-t pt-4">
              <h4 className="text-sm text-muted-foreground">{o.cash && o.state !== 'open' ? 'Customer' : 'Send to'}</h4>
              {o.address ? (
                <>
                  <p className="font-semibold wrap-anywhere">{o.recipient}</p>
                  <p className="whitespace-pre-line wrap-anywhere">{o.address}</p>
                  <a href={`tel:+977${o.phone}`} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">{o.phone}</a>
                  {o.email && <a href={`mailto:${o.email}`} className="flex min-h-11 items-center text-brand underline underline-offset-4 wrap-anywhere">{o.email}</a>}
                </>
              ) : <p>This order was made before we asked for an address.</p>}
            </div>
            {o.cash && o.state === 'open' && <FinishOrder order={o} ours={ours} onDone={onDone} />}
          </Card>
        </li>
      ))}
    </ul>
  )
}
