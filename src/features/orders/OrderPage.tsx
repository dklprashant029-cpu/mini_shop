import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { useProducts } from '@/features/catalog/products'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { CancelOrder } from './components/CancelOrder'
import { ReturnItem } from './components/ReturnItem'
import { OrderStatusBadge } from './components/OrderStatusBadge'
import { fetchOrder, isCash, onTheWay, orderDate, orderNumber, type Order, type OrderStatus } from './orders'

const meaning: Record<OrderStatus, string> = {
  paid: 'We’ve confirmed your payment with Khalti.',
  pending: 'We haven’t confirmed a payment for this order.',
  failed: 'The payment didn’t go through, so this order won’t be sent.',
  placed: 'Your order is placed. Pay in cash when it arrives.',
  delivered: 'Your order has been delivered and paid for in cash.',
  cancelled: 'This order was cancelled, so there’s nothing to pay.',
}

export function OrderPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { reload } = useProducts()
  const { loading, failed, data, retry } = useLoaded(`${user?.id} ${id}`, () => fetchOrder(id))
  /* The button is gone afterwards, so keyboard users continue from the top. The stock has just gone up */
  const cancelled = () => { toast('Order cancelled'); document.getElementById('main')?.focus(); retry(); reload() }
  const asked = () => { toast('Return request sent'); document.getElementById('main')?.focus(); retry() }
  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/orders" className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />My orders
      </Link>
      <div className="mt-2">
        {loading || failed ? <Waiting what="the order" failed={failed} retry={retry} /> : data ? <Receipt order={data} onCancelled={cancelled} onAsked={asked} /> : <NoOrder />}
      </div>
    </div>
  )
}

function NoOrder() {
  useTitle('Order not found')
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">We can’t find that order</h1>
      <p>The link may be wrong, or the order was made with a different account.</p>
    </div>
  )
}

function Receipt({ order, onCancelled, onAsked }: { order: Order; onCancelled: () => void; onAsked: () => void }) {
  const title = `${order.status === 'paid' || order.status === 'delivered' ? 'Receipt' : 'Order'} ${orderNumber(order)}`
  useTitle(title)
  const coming = onTheWay(order)
  const due = order.order_items.reduce((sum, i) => (i.state === 'open' ? sum + i.unit_price_paisa * i.quantity : sum), 0)
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">{title}</h1>
      <div className="grid justify-items-start gap-2">
        <OrderStatusBadge status={order.status} onTheWay={coming} />
        <p>{coming ? 'Your order is on its way. Pay in cash when it arrives.' : meaning[order.status]}</p>
        <p className="text-sm text-muted-foreground">Ordered <time dateTime={order.created_at}>{orderDate(order)}</time></p>
      </div>
      {order.status === 'pending' && (
        <Button asChild variant="outline" className="justify-self-start"><Link to={`/checkout/return?purchase_order_id=${order.id}`}>Check this payment</Link></Button>
      )}
      <Card className="gap-0 px-4 py-0">
        <ul>
          {order.order_items.map((item) => (
            <li key={item.id} className="grid gap-1 border-b py-4">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <h2 className="font-sans font-bold wrap-anywhere">{item.product_name}</h2>
                <PriceTag paisa={item.unit_price_paisa * item.quantity} />
              </div>
              <p className="text-sm text-muted-foreground">{item.quantity} × <PriceTag paisa={item.unit_price_paisa} /></p>
              {order.status === 'placed' && item.state === 'delivered' && <p className="text-success">Delivered</p>}
              {order.status === 'placed' && item.state === 'open' && item.sent_at && <p className="text-brand">On the way</p>}
              {item.state === 'cancelled' && <p className="text-destructive">{item.by_customer ? 'Cancelled by you' : 'Cancelled by the shop'}</p>}
              {item.state === 'delivered' && <ReturnItem item={item} onDone={onAsked} />}
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 py-4 text-xl"><span>Total</span><PriceTag paisa={order.total_paisa} /></p>
        {isCash(order) && due > 0 && due !== order.total_paisa && <p className="flex flex-wrap items-baseline justify-between gap-x-4 border-t py-4"><span>Still to pay in cash</span><PriceTag paisa={due} /></p>}
      </Card>
      {coming ? <p className="text-sm text-muted-foreground">It can’t be cancelled here any more. If you no longer want it, tell the person who brings it.</p>
        : order.status === 'placed' && <div><CancelOrder order={order} onDone={onCancelled} /></div>}
      {order.address && (
        <div>
          <h2 className="text-2xl">Delivery</h2>
          <p className="mt-2 font-semibold wrap-anywhere">{order.recipient}</p>
          <p className="whitespace-pre-line wrap-anywhere">{order.address}</p>
          <p>{order.phone}</p>
          <p className="wrap-anywhere">{order.email}</p>
        </div>
      )}
      {order.transaction_id && (
        <p className="text-sm text-muted-foreground wrap-anywhere">Khalti transaction: {order.transaction_id}</p>
      )}
    </div>
  )
}
