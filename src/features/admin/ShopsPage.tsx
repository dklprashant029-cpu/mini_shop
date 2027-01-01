import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { LongField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ShopStatus } from '@/features/seller/ShopStatus'
import { decideShop, fetchShops, ShopError, type Shop } from '@/features/seller/shops'
import { useProducts } from '@/features/catalog/products'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { Waiting } from './admin'

export function ShopsPage() {
  const { data: shops, failed, retry } = useLoaded('shops', fetchShops)
  useTitle('Manage shops')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl leading-tight lg:text-4xl">Manage shops</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/admin">Manage products</Link></Button>
          <Button asChild variant="outline"><Link to="/admin/dashboard">Dashboard</Link></Button>
        </div>
      </div>
      <div className="mt-6">
        {!shops ? <Waiting what="the shops" failed={failed} retry={retry} />
          : shops.length === 0 ? <p>Nobody has asked to open a shop yet. New requests will appear here.</p>
          : (
            <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {shops.map((s) => <li key={s.id} className="min-w-0"><ShopCard loaded={s} /></li>)}
            </ul>
          )}
      </div>
    </>
  )
}

const done = { approved: 'approved', refused: 'refused', suspended: 'suspended', pending: '' }

function ShopCard({ loaded }: { loaded: Shop }) {
  const [shop, setShop] = useState(loaded)
  const { reload } = useProducts()
  /* Refusing and suspending need a reason before they happen */
  const [asking, setAsking] = useState<'refused' | 'suspended' | null>(null)
  const [missing, setMissing] = useState(false)
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  const decide = async (decision: Shop['status'], why = '') => {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await decideShop(shop, decision, why)
      setShop({ ...shop, status: decision, reason: why })
      setAsking(null)
      reload() /* its products appear or disappear */
      toast(`${shop.name} ${done[decision]}`)
      heading.current?.focus() /* the button that was pressed has gone */
    } catch (error) {
      if (!(error instanceof ShopError)) console.warn(error)
      setFailure(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const why = String(new FormData(e.currentTarget).get('why')).trim().replace(/\r\n/g, '\n')
    setMissing(!why)
    if (why && asking) decide(asking, why)
  }
  const ask = (next: typeof asking) => { setAsking(next); setMissing(false); setFailure('') }

  return (
    <Card className="grid justify-items-start gap-3 p-4 md:p-6">
      <h2 ref={heading} tabIndex={-1} className="font-sans text-lg font-bold outline-none wrap-anywhere">{shop.name}</h2>
      <ShopStatus status={shop.status} />
      <p className="whitespace-pre-line wrap-anywhere">{shop.description}</p>
      <a href={`tel:+977${shop.phone}`} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">{shop.phone}</a>
      <p className="text-sm text-muted-foreground">Asked on {new Date(shop.created_at).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kathmandu' })}</p>
      {shop.reason && <p className="whitespace-pre-line wrap-anywhere"><strong>Reason:</strong> {shop.reason}</p>}
      {asking ? (
        <form onSubmit={submit} noValidate className="grid w-full gap-4">
          <LongField label={asking === 'refused' ? 'Why are you refusing it?' : 'Why are you suspending it?'} name="why" rows={3} maxLength={300} autoFocus error={missing ? 'Write a reason first.' : undefined} hint="The shop’s owner will read this." />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" aria-disabled={busy}>{busy ? 'Saving…' : asking === 'refused' ? 'Refuse shop' : 'Suspend shop'}</Button>
            <Button type="button" variant="outline" onClick={() => ask(null)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(shop.status === 'pending' || shop.status === 'suspended') && (
            <Button aria-disabled={busy} aria-label={`${shop.status === 'pending' ? 'Approve' : 'Reopen'} ${shop.name}`} onClick={() => decide('approved')}>{shop.status === 'pending' ? 'Approve' : 'Reopen'}</Button>
          )}
          {shop.status === 'pending' && <Button variant="outline" aria-label={`Refuse ${shop.name}`} onClick={() => ask('refused')}>Refuse</Button>}
          {shop.status === 'approved' && <Button variant="outline" aria-label={`Suspend ${shop.name}`} onClick={() => ask('suspended')}>Suspend</Button>}
        </div>
      )}
      {failure && <p role="alert" className="text-destructive">{failure}</p>}
    </Card>
  )
}
