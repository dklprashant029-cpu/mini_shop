import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { OrderStatusBadge } from './components/OrderStatusBadge'
import { fetchOrder, orderDate, orderNumber, type Order, type OrderStatus } from './orders'

const meaning: Record<OrderStatus, string> = {
  paid: 'We’ve confirmed your payment with Khalti.',
  pending: 'We haven’t confirmed a payment for this order.',
  failed: 'The payment didn’t go through, so this order won’t be sent.',
}

export function OrderPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { loading, failed, data, retry } = useLoaded(`${user?.id} ${id}`, () => fetchOrder(id))
  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/orders" className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />My orders
      </Link>
      <div className="mt-2">
        {loading || failed ? <Waiting what="the order" failed={failed} retry={retry} /> : data ? <Receipt order={data} /> : <NoOrder />}
      </div>
    </div>
  )
}

function NoOrder() {
  useTitle('Order not found')
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl leading-tight lg:text-5xl">We can’t find that order</h1>
      <p>The link may be wrong, or the order was made with a different account.</p>
    </div>
  )
}

function Receipt({ order }: { order: Order }) {
  const title = `${order.status === 'paid' ? 'Receipt' : 'Order'} ${orderNumber(order)}`
  useTitle(title)
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl leading-tight lg:text-5xl">{title}</h1>
      <div className="grid justify-items-start gap-2">
        <OrderStatusBadge status={order.status} />
        <p>{meaning[order.status]}</p>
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
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 py-4 text-xl"><span>Total</span><PriceTag paisa={order.total_paisa} /></p>
      </Card>
      {order.transaction_id && (
        <p className="text-sm text-muted-foreground wrap-anywhere">Khalti transaction: {order.transaction_id}</p>
      )}
    </div>
  )
}
