import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { orderDate } from '@/features/orders/orders'
import { MoneyFigures } from '@/features/seller/MoneyFigures'
import { fetchSellerMoney, recordPayout, removePayout, setCommission, type ShopMoney } from '@/features/seller/sales'
import { ShopError } from '@/features/seller/shops'
import { formatNpr, parseNpr } from '@/lib/money'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { Waiting } from './admin'

/** What each seller is owed, a record of what was sent to them, and the commission. */
export function SellerMoneyPage() {
  const { data, failed, retry } = useLoaded('seller money', fetchSellerMoney)
  const heading = useRef<HTMLHeadingElement>(null)
  /* The page loads again after a change, so keyboard users continue from the top */
  const changed = (message: string) => { toast(message); heading.current?.focus(); retry() }
  useTitle('Seller payments')
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="text-2xl leading-tight outline-none lg:text-4xl">Seller payments</h1>
        <Button asChild variant="outline"><Link to="/admin/dashboard">Dashboard</Link></Button>
      </div>
      <p className="mt-4 max-w-prose text-muted-foreground">Sellers keep the cash they collect on delivery. When a customer pays online, the money comes to you: send the seller their part yourself, then record it here.</p>
      <div className="mt-6 grid gap-6">
        {!data ? <Waiting what="the payments" failed={failed} retry={retry} /> : (
          <>
            <Commission percent={data.commission_percent} onSaved={changed} />
            {data.shops.length === 0 ? <p>There are no approved shops yet.</p> : (
              <ul className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
                {data.shops.map((s) => <li key={s.id} className="min-w-0"><ShopCard shop={s} onSaved={changed} /></li>)}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  )
}

/** Runs one change at a time, and turns a refusal into words. */
function useChange(onSaved: (message: string) => void) {
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const run = async (change: () => Promise<void>, message: string) => {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await change()
      onSaved(message)
    } catch (error) {
      if (!(error instanceof ShopError)) console.warn(error)
      setFailure(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }
  return { busy, failure, run }
}

function Commission({ percent, onSaved }: { percent: number; onSaved: (message: string) => void }) {
  const { busy, failure, run } = useChange(onSaved)
  const [problem, setProblem] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const text = String(new FormData(e.currentTarget).get('percent')).trim()
    const next = /^\d{1,2}$/.test(text) && Number(text) <= 50 ? Number(text) : null
    setProblem(next === null ? 'Write a whole number from 0 to 50.' : '')
    if (next !== null) run(() => setCommission(next), `Commission is now ${next}%`)
  }
  return (
    <Card className="max-w-xl p-4 md:p-6">
      <form onSubmit={submit} noValidate className="grid justify-items-start gap-4">
        <Field label="Commission (%)" name="percent" inputMode="numeric" autoComplete="off" defaultValue={percent} error={problem} hint="Your share of each sale by a seller. A change counts for new orders only." />
        {failure && <p role="alert" className="text-destructive">{failure}</p>}
        <Button type="submit" variant="outline" aria-disabled={busy}>{busy ? 'Saving…' : 'Save commission'}</Button>
      </form>
    </Card>
  )
}

function ShopCard({ shop, onSaved }: { shop: ShopMoney; onSaved: (message: string) => void }) {
  const { busy, failure, run } = useChange(onSaved)
  const [problem, setProblem] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const amount = parseNpr(String(data.get('amount')))
    const wrong = !amount ? 'Write the amount in rupees, for example 1299 or 1299.50.' : amount > shop.owed_paisa ? `That’s more than the ${formatNpr(shop.owed_paisa)} you owe.` : ''
    setProblem(wrong)
    if (!wrong) run(() => recordPayout(shop, amount!, String(data.get('note')).trim()), `Payment to ${shop.name} recorded`)
  }
  return (
    <Card className="grid gap-4 p-4 md:p-6">
      <div>
        <h2 className="font-sans text-lg font-bold wrap-anywhere">{shop.name}</h2>
        <a href={`tel:+977${shop.phone}`} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">{shop.phone}</a>
      </div>
      <MoneyFigures money={shop} />
      {shop.owed_paisa > 0 && (
        <form onSubmit={submit} noValidate aria-label={`Record a payment to ${shop.name}`} className="grid gap-4 border-t pt-4">
          <Field label="Amount you sent (NPR)" name="amount" inputMode="decimal" autoComplete="off" defaultValue={(shop.owed_paisa / 100).toFixed(2)} error={problem} />
          <Field label="Note (optional)" name="note" autoComplete="off" maxLength={200} hint="For example the transaction number. The seller sees it." />
          <Button type="submit" className="justify-self-start" aria-disabled={busy}>{busy ? 'Saving…' : 'Record payment'}</Button>
        </form>
      )}
      {shop.payouts.length > 0 && (
        <ul aria-label="Payments recorded" className="grid divide-y border-t">
          {shop.payouts.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 py-2">
              <span className="min-w-0 wrap-anywhere"><PriceTag paisa={p.paisa} /><br /><span className="text-sm text-muted-foreground">{orderDate(p)}{p.note && `, ${p.note}`}</span></span>
              <Button variant="outline" aria-disabled={busy} aria-label={`Remove the payment of ${formatNpr(p.paisa)} to ${shop.name}`} onClick={() => run(() => removePayout(p), 'Payment removed')}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {failure && <p role="alert" className="text-destructive">{failure}</p>}
    </Card>
  )
}
