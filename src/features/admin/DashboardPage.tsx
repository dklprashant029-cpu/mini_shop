import { Banknote, PackageMinus, ReceiptText, Star, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { OrderStatusBadge } from '@/features/orders/components/OrderStatusBadge'
import { orderDate, orderNumber } from '@/features/orders/orders'
import { DeleteReview } from '@/features/reviews/components/DeleteReview'
import { Stars } from '@/features/reviews/components/Stars'
import { reviewDate } from '@/features/reviews/reviews'
import { useWaiting, WaitingCount } from '@/features/seller/waiting'
import { formatNpr } from '@/lib/money'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { Waiting } from './admin'
import { fetchDashboard, type Dashboard } from './dashboard'

export function DashboardPage() {
  const [version, setVersion] = useState(0)
  const { data, failed, retry } = useLoaded(String(version), fetchDashboard)
  const { ours } = useWaiting()
  useTitle('Dashboard')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-navy p-6 text-on-navy shadow-card md:p-8">
        <div className="grid gap-1">
          <h1 className="text-2xl leading-tight lg:text-4xl">Dashboard</h1>
          <p>Your sales, stock and reviews in one place.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="border-transparent text-foreground"><Link to="/admin">Manage products</Link></Button>
          <Button asChild variant="outline" className="border-transparent text-foreground"><Link to="/admin/shops">Manage shops</Link></Button>
          <Button asChild variant="outline" className="border-transparent text-foreground"><Link to="/admin/orders">Orders to send <WaitingCount count={ours} /></Link></Button>
          <Button asChild variant="outline" className="border-transparent text-foreground"><Link to="/admin/payments">Seller payments</Link></Button>
          <Button asChild variant="outline" className="border-transparent text-foreground"><Link to="/admin/newsletter">Newsletter</Link></Button>
          <Button variant="outline" className="border-transparent text-foreground" onClick={() => setVersion((n) => n + 1)}>Refresh</Button>
        </div>
      </div>
      <div className="mt-6">
        {data ? <Summary data={data} onChange={() => setVersion((n) => n + 1)} /> : <Waiting what="the dashboard" failed={failed} retry={retry} />}
      </div>
    </>
  )
}

function Summary({ data, onChange }: { data: Dashboard; onChange: () => void }) {
  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 lg:grid-cols-4">
        <Figure icon={Banknote} tint="bg-success/10 text-success" label="Your sales this month" value={formatNpr(data.month_paisa)} note={`${formatNpr(data.sales_paisa)} in total. Sellers sold ${formatNpr(data.sellers_month_paisa)} this month`} />
        <Figure icon={ReceiptText} tint="bg-brand/10 text-brand" label="Finished orders" value={data.paid} note={`${data.waiting} waiting for delivery, ${data.pending} for online payment`} />
        <Figure icon={PackageMinus} tint="bg-destructive/10 text-destructive" label="Low or sold out" value={data.low_stock.length} note="Products with 5 or fewer left" />
        <Figure icon={Star} tint="bg-warning/10 text-warning" label="Average rating" value={data.average === null ? 'None yet' : `${data.average.toFixed(1)} of 5`} note={`${data.reviews} ${data.reviews === 1 ? 'review' : 'reviews'}`} />
      </dl>
      {data.short_orders.length > 0 && (
        <Panel title="Paid orders without enough stock">
          <p>These customers have paid, but someone else bought the last ones first. Send the product when you have it, or refund them.</p>
          <OrderRows orders={data.short_orders} />
        </Panel>
      )}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="Running low">
          {data.low_stock.length === 0 ? <p>Each of your products has more than 5 left.</p> : (
            <Rows>{data.low_stock.map((p) => (
              <Row key={p.id}>
                <span className="min-w-0 wrap-anywhere">{p.name}<br /><span className={p.stock < 1 ? 'text-destructive' : 'text-muted-foreground'}>{p.stock < 1 ? 'Sold out' : `${p.stock} left`}</span></span>
                <Button asChild variant="outline"><Link to={`/admin/product/${p.id}`} aria-label={`Add stock: ${p.name}`}>Add stock</Link></Button>
              </Row>
            ))}</Rows>
          )}
        </Panel>
        <Panel title="Best sellers">
          {data.best_sellers.length === 0 ? <p>Nothing has been sold yet.</p> : (
            <Rows>{data.best_sellers.map((p) => (
              <Row key={p.id}><span className="min-w-0 wrap-anywhere">{p.name}</span><span className="shrink-0 font-semibold">{p.sold} sold</span></Row>
            ))}</Rows>
          )}
        </Panel>
        <Panel title="Recent orders">
          {data.recent_orders.length === 0 ? <p>There are no orders yet.</p> : <OrderRows orders={data.recent_orders} />}
        </Panel>
        <Panel title="Latest reviews">
          {data.latest_reviews.length === 0 ? <p>There are no reviews yet.</p> : (
            <Rows>{data.latest_reviews.map((r) => (
              <Row key={r.id}>
                <div className="grid min-w-0 gap-1">
                  <Link to={`/product/${r.product_id}`} className="inline-flex min-h-11 items-center font-semibold wrap-anywhere text-brand underline-offset-4 hover:underline">{r.product_name}</Link>
                  <Stars rating={r.rating} />
                  {r.comment && <p className="line-clamp-3 wrap-anywhere">{r.comment}</p>}
                  <p className="text-sm wrap-anywhere text-muted-foreground">{r.name}, {reviewDate(r)}</p>
                </div>
                <DeleteReview review={r} onDeleted={() => { toast('Review deleted'); onChange() }} />
              </Row>
            ))}</Rows>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Figure({ icon: Icon, tint, label, value, note }: { icon: LucideIcon; tint: string; label: string; value: ReactNode; note: string }) {
  return (
    <Card className="gap-1 p-4">
      <dt className="flex items-start justify-between gap-2 text-sm text-muted-foreground">
        {label}<span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-md ${tint}`}><Icon className="size-4" /></span>
      </dt>
      <dd className="text-2xl font-bold wrap-anywhere">{value}</dd>
      <dd className="text-sm text-muted-foreground">{note}</dd>
    </Card>
  )
}

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card className="gap-4 p-4 md:p-6"><h2 className="text-2xl">{title}</h2>{children}</Card>
)
const Rows = ({ children }: { children: ReactNode }) => <ul className="grid divide-y">{children}</ul>
const Row = ({ children }: { children: ReactNode }) => <li className="flex items-center justify-between gap-4 py-2">{children}</li>

function OrderRows({ orders }: { orders: Dashboard['recent_orders'] }) {
  return (
    <Rows>{orders.map((o) => (
      <Row key={o.id}>
        <span className="min-w-0"><span className="font-semibold">{orderNumber(o)}</span><br /><time dateTime={o.created_at} className="text-sm text-muted-foreground">{orderDate(o)}</time></span>
        <span className="grid shrink-0 justify-items-end gap-1"><PriceTag paisa={o.total_paisa} /><OrderStatusBadge status={o.status} /></span>
      </Row>
    ))}</Rows>
  )
}
