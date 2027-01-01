import { Link } from 'react-router'
import { AskFirst } from '@/components/AskFirst'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { useCart } from '@/features/cart/cart'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { unanswered } from '@/features/checkout/payment'
import { useSaved } from '@/features/saved/saved'
import { supabase } from '@/lib/supabase'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { OrderStatusBadge } from './components/OrderStatusBadge'
import { fetchOrders, onTheWay, orderDate, orderNumber, type Order } from './orders'

export function OrdersPage() {
  const { user, who } = useAuth()
  const { data, failed, retry } = useLoaded(who?.id ?? '', fetchOrders)
  const { clear } = useCart()
  const { forget } = useSaved()
  useTitle('My orders')
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-4xl">My orders</h1>
      <div className="mt-6">
        {!data ? <Waiting what="your orders" failed={failed} retry={retry} />
          : data.length === 0 ? (
            <div className="grid justify-items-start gap-4">
              <p>You haven’t ordered anything yet. When you do, your receipts will be here.</p>
              <Button asChild><Link to="/shop">See all products</Link></Button>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.map((order) => <li key={order.id}><OrderCard order={order} /></li>)}
            </ul>
          )}
      </div>
      {who && !user && (
        <div className="mt-8 grid justify-items-start gap-4 border-t pt-6">
          <p className="max-w-prose text-muted-foreground">You ordered without an account, so these orders can only be seen on this device. Signing in or clearing the browser’s data hides them for good.</p>
          <AskFirst outline button="Forget me on this device" title="Forget your orders here?" text="Your orders will still be delivered, but you won’t be able to see, cancel or return them here any more. Your cart and saved products are emptied too." yes="Yes, forget me" no="Keep them" act={leave} onDone={() => { clear(); forget(); unanswered.done() }} />
        </div>
      )}
    </>
  )
}

async function leave() {
  const error = supabase ? (await supabase.auth.signOut({ scope: 'local' })).error : null
  if (error) throw error
}

const answer = { asked: 'waiting for the shop', accepted: 'accepted', refused: 'not accepted', returned: 'done' }

function OrderCard({ order }: { order: Order }) {
  const number = orderNumber(order)
  const returns = order.order_items.filter((i) => i.return_state)
  return (
    <Card className="h-full gap-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans font-bold">Order {number}</h2>
        <OrderStatusBadge status={order.status} onTheWay={onTheWay(order)} />
      </div>
      <p className="text-sm text-muted-foreground"><time dateTime={order.created_at}>{orderDate(order)}</time></p>
      <p className="wrap-anywhere">{order.order_items.map((i) => `${i.quantity} × ${i.product_name}`).join(', ')}</p>
      {returns.map((i) => <p key={i.id} className="text-sm text-muted-foreground wrap-anywhere">Return of {i.product_name}: {answer[i.return_state!]}</p>)}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
        <PriceTag paisa={order.total_paisa} />
        <Button asChild variant="outline">
          <Link to={`/orders/${order.id}`} aria-label={`View order ${number}`}>View order</Link>
        </Button>
      </div>
    </Card>
  )
}
