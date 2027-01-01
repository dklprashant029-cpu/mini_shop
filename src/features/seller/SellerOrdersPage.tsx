import { useRef } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { orderDate } from '@/features/orders/orders'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { MoneyFigures } from './MoneyFigures'
import { fetchMySales } from './sales'
import { SoldOrders } from './SoldOrders'

/** A seller's orders and money. Open to a suspended shop too, because orders already made must still be finished. */
export function SellerOrdersPage() {
  const { user } = useAuth()
  const { data, loading, failed, retry } = useLoaded(`sales ${user?.id}`, fetchMySales)
  const heading = useRef<HTMLHeadingElement>(null)
  /* The page loads again after a change, so keyboard users continue from the top */
  const done = (message: string) => { toast(message); heading.current?.focus(); retry() }
  useTitle('Shop orders')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="text-2xl leading-tight outline-none lg:text-4xl">Shop orders</h1>
        <Button asChild variant="outline"><Link to="/sell">Your shop</Link></Button>
      </div>
      <div className="mt-6 grid gap-6">
        {loading || failed ? <Waiting what="your orders" failed={failed} retry={retry} /> : !data ? <p>You don’t have a shop yet.</p> : (
          <>
            <Card className="grid max-w-xl gap-4 p-4 md:p-6">
              <h2 className="text-2xl">Your money</h2>
              <MoneyFigures money={data} />
              {data.payouts.length > 0 && (
                <ul aria-label="Payments to you" className="grid gap-2 text-sm text-muted-foreground">
                  {data.payouts.map((p) => <li key={p.id} className="wrap-anywhere"><PriceTag paisa={p.paisa} /> sent {orderDate(p)}{p.note && `, ${p.note}`}</li>)}
                </ul>
              )}
            </Card>
            <section className="grid gap-4"><h2 className="text-2xl">Orders</h2><SoldOrders orders={data.orders} onDone={done} /></section>
          </>
        )}
      </div>
    </>
  )
}
