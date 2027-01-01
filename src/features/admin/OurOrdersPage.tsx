import { useRef } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { fetchOurOrders } from '@/features/seller/sales'
import { SoldOrders } from '@/features/seller/SoldOrders'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { Waiting } from './admin'

/** Orders for our own products. Each seller sees theirs on their own page. */
export function OurOrdersPage() {
  const { data, failed, retry } = useLoaded('our orders', fetchOurOrders)
  const heading = useRef<HTMLHeadingElement>(null)
  const done = (message: string) => { toast(message); heading.current?.focus(); retry() }
  useTitle('Orders to send')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="text-2xl leading-tight outline-none lg:text-4xl">Orders to send</h1>
        <Button asChild variant="outline"><Link to="/admin/dashboard">Dashboard</Link></Button>
      </div>
      <p className="mt-4 text-muted-foreground">Only your own products. Sellers see and send theirs themselves.</p>
      <div className="mt-6">{data ? <SoldOrders orders={data} ours onDone={done} /> : <Waiting what="the orders" failed={failed} retry={retry} />}</div>
    </>
  )
}
