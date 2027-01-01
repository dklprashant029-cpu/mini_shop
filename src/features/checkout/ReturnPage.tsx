import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { useCart } from '@/features/cart/cart'
import { useProducts } from '@/features/catalog/products'
import type { OrderStatus } from '@/features/orders/orders'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { unanswered, verifyPayment } from './payment'

const cash = { title: 'Order placed', text: 'You’re paying for this order in cash when it arrives.' }
const words: Record<OrderStatus, { title: string; text: string }> = {
  paid: { title: 'Payment received', text: 'Thank you. Khalti has confirmed your payment and your order is placed.' },
  pending: { title: 'Payment not confirmed yet', text: 'Khalti hasn’t confirmed a payment for this order. If you’ve just paid, wait a minute and check again. Please don’t pay twice.' },
  failed: { title: 'Payment didn’t go through', text: 'The payment was cancelled or ran out of time, so nothing was ordered. To try again, open your cart and check out.' },
  placed: cash,
  delivered: cash,
  cancelled: { title: 'Order cancelled', text: 'This order was cancelled, so there’s nothing to pay.' },
}

/**
 * Where Khalti sends the buyer. The address also carries a status, which anyone could type,
 * so it is ignored: only the order's ID is used, and the server asks Khalti itself.
 */
export function ReturnPage() {
  const [query] = useSearchParams()
  const { user } = useAuth()
  const { reload } = useProducts()
  const { clear } = useCart()
  const id = query.get('purchase_order_id') ?? ''
  const { loading, failed, data: status, retry } = useLoaded(`${user?.id} ${id}`, () => verifyPayment(id))
  const says = status ? words[status] : { title: 'We can’t find that order', text: 'The link may be wrong, or the order was made with a different account.' }
  useTitle(loading || failed ? 'Checking your payment' : says.title)

  /* The stock has just gone down, and what was in the cart is bought. Opening this page again later leaves a new cart alone */
  useEffect(() => {
    if (status === 'paid') {
      reload()
      if (unanswered.read() === 'online') clear()
    }
    if (status === 'paid' || status === 'failed') unanswered.done()
  }, [status])

  if (loading || failed) {
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl leading-tight lg:text-4xl">Checking your payment</h1>
        <Waiting what="the result from Khalti" failed={failed} retry={retry} />
      </div>
    )
  }
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">{says.title}</h1>
      <p role="status" className="max-w-prose">{says.text}</p>
      <div className="flex flex-wrap gap-2">
        {status === 'pending' && <Button onClick={retry}>Check again</Button>}
        {status === 'paid' && <Button asChild><Link to={`/orders/${id}`}>See your receipt</Link></Button>}
        {status === 'failed' && <Button asChild><Link to="/shop">See all products</Link></Button>}
        {status !== 'paid' && <Button asChild variant="outline"><Link to="/orders">My orders</Link></Button>}
      </div>
    </div>
  )
}
