import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Field, LongField, SelectField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { beGuest, explain, useAuth } from '@/features/auth/auth'
import { useCart } from '@/features/cart/cart'
import { Totals } from '@/features/cart/components/Totals'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { smaller } from '@/features/catalog/details'
import { useProducts, WhenLoaded } from '@/features/catalog/products'
import { parseMobile } from '@/features/seller/shops'
import { useTitle } from '@/lib/use-title'
import { provinces, withDistrict } from './districts'
import { explainPayment, newKey, onlinePayment, orderWithCash, PaymentError, startPayment, unanswered, type Delivery } from './payment'

export function CheckoutPage({ onCart }: { onCart: () => void }) {
  useTitle('Review your order')
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl leading-tight lg:text-4xl">Review your order</h1>
      <WhenLoaded><Review onCart={onCart} /></WhenLoaded>
    </div>
  )
}

const fields = ['recipient', 'phone', 'email', 'district', 'address'] as const

function Review({ onCart }: { onCart: () => void }) {
  const { lines, clear } = useCart()
  const { user, who } = useAuth()
  const { reload, savedAt } = useProducts()
  const go = useNavigate()
  const offline = savedAt !== null
  const [online, setOnline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [missing, setMissing] = useState<Partial<Record<typeof fields[number], string>>>({})
  /* The same order sent again keeps its key, so a lost answer can't turn into two orders */
  const sent = useRef({ order: '', key: '' })
  const [unsure] = useState(() => unanswered.read() === 'cash')
  const total = lines.reduce((sum, l) => sum + l.product.price_paisa * l.quantity, 0)
  const short = lines.some((l) => l.quantity > l.product.stock)

  /* Back from Khalti can bring this page back exactly as it was left, still waiting */
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false) }
    addEventListener('pageshow', back)
    return () => removeEventListener('pageshow', back)
  }, [])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy || short || offline) return
    const form = e.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? '').trim().replace(/\r\n/g, '\n')
    const delivery: Delivery = { recipient: text('recipient'), phone: parseMobile(text('phone')) ?? '', email: text('email'), address: text('address') && withDistrict(text('address'), text('district')) }
    const found: typeof missing = {}
    if (delivery.recipient.length < 2) found.recipient = 'Write the name of the person who will receive it.'
    if (!delivery.phone) found.phone = 'Write a Nepali mobile number: 10 digits starting with 97 or 98.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(delivery.email)) found.email = 'Write an email address, for example name@example.com.'
    if (!text('district')) found.district = 'Choose the district it should go to.'
    if (text('address').length < 5) found.address = 'Write the full address, for example the area, street and city.'
    setMissing(found)
    const first = fields.find((k) => found[k])
    if (first) {
      const field = form.elements.namedItem(first)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    setBusy(true)
    setProblem('')
    if (!who) {
      const error = await beGuest()
      if (error) { setProblem(explain(error)); setBusy(false); return }
    }
    try {
      if (online) {
        const page = await startPayment(lines, total, delivery)
        unanswered.set('online')
        location.assign(page)
        return
      }
      const order = JSON.stringify([lines.map((l) => [l.product.id, l.quantity]), total, delivery])
      if (sent.current.order !== order) sent.current = { order, key: newKey() }
      unanswered.set('cash')
      const id = await orderWithCash(lines, total, delivery, sent.current.key)
      unanswered.done()
      go(`/orders/${id}`, { replace: true })
      toast('Order placed')
      clear()
      reload() /* the stock has just gone down */
    } catch (error) {
      /* A refusal means nothing was ordered. Without an answer we can't tell */
      if (error instanceof PaymentError && error.code !== 'offline' && error.code !== 'failed') unanswered.done()
      setProblem(explainPayment(error, !online))
      setBusy(false)
      reload() /* so the prices and stock below are today's */
    }
  }

  if (lines.length === 0) {
    return (
      <div className="mt-6 grid justify-items-start gap-4">
        <p>Your cart is empty, so there’s nothing to order.</p>
        <Button asChild><Link to="/shop">See all products</Link></Button>
      </div>
    )
  }
  return (
    <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
      {unsure && (
        <div role="status" className="grid justify-items-start gap-2 rounded-lg border bg-warning/10 p-4">
          <p className="font-semibold text-warning">Your last order may already be placed. We lost the connection before the answer came.</p>
          <Button asChild variant="outline"><Link to="/orders">Check My orders first</Link></Button>
        </div>
      )}
      <Card className="gap-0 px-4 py-0">
        <ul>
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="flex gap-4 border-b py-4">
              <img src={product.image_path} srcSet={smaller(product.image_path)} sizes="64px" alt="" width={64} height={64} className="size-16 shrink-0 rounded-md border object-cover" />
              <div className="grid min-w-0 grow content-start gap-1">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <h2 className="font-sans font-bold wrap-anywhere">{product.name}</h2>
                <PriceTag paisa={product.price_paisa * quantity} />
              </div>
              <p className="text-sm text-muted-foreground">{quantity} × <PriceTag paisa={product.price_paisa} /></p>
              {quantity > product.stock && (
                <p className="text-destructive">{product.stock < 1 ? 'Sold out. Remove it from your cart to go on.' : `Only ${product.stock} left. Lower the quantity in your cart to go on.`}</p>
              )}
              </div>
            </li>
          ))}
        </ul>
        <div className="py-4"><Totals items={lines} label="Total" /></div>
      </Card>
      <Card className="grid gap-4 p-4 md:p-6">
        <div className="grid gap-1">
          <h2 className="text-2xl">Where should it go?</h2>
          <p className="text-sm text-muted-foreground">Only the shops that sell these items will get these details.</p>
        </div>
        <Field label="Full name" name="recipient" autoComplete="name" maxLength={80} error={missing.recipient} />
        <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" error={missing.phone} hint="The shop may call you before delivering." />
        <Field label="Email" name="email" type="email" autoComplete="email" maxLength={200} defaultValue={user?.email} error={missing.email} />
        <SelectField label="District" name="district" defaultValue="" error={missing.district}>
          <option value="" disabled>Choose…</option>
          {provinces.map(([province, all]) => <optgroup key={province} label={province}>{all.map((d) => <option key={d}>{d}</option>)}</optgroup>)}
        </SelectField>
        <LongField label="Address" name="address" autoComplete="street-address" rows={3} maxLength={280} error={missing.address} hint="Area, street, city, and a landmark if it helps." />
      </Card>
      <Card className="grid gap-2 p-4 md:p-6">
        {onlinePayment ? (
          <fieldset>
            <legend className="text-2xl">How will you pay?</legend>
            <Choice checked={!online} onChange={() => setOnline(false)}>Cash on delivery</Choice>
            <Choice checked={online} onChange={() => setOnline(true)}>Khalti (test payment, no real money is taken)</Choice>
          </fieldset>
        ) : <h2 className="text-2xl">Cash on delivery</h2>}
        {!online && <p>Pay in cash when your order arrives. If your items come from different shops, each shop delivers and collects its own part.</p>}
      </Card>
      {offline && <p>You can order when you’re back online and we’ve checked today’s prices.</p>}
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      <div className="flex flex-col gap-2 md:flex-row">
        <Button type="submit" aria-disabled={busy} disabled={short || offline}>{online ? (busy ? 'Opening Khalti…' : 'Pay with Khalti') : busy ? 'Placing your order…' : 'Place order'}</Button>
        <Button type="button" variant="outline" aria-haspopup="dialog" disabled={busy} onClick={onCart}>Change cart</Button>
      </div>
    </form>
  )
}

const Choice = ({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: string }) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-3">
    <input type="radio" name="method" checked={checked} onChange={onChange} className="size-5 shrink-0 accent-brand" />
    <span>{children}</span>
  </label>
)
