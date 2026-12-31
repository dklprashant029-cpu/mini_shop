import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useCart } from '@/features/cart/cart'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { useProducts, WhenLoaded } from '@/features/catalog/products'
import { useTitle } from '@/lib/use-title'
import { explainPayment, startPayment } from './payment'

export function CheckoutPage({ onCart }: { onCart: () => void }) {
  useTitle('Review your order')
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl leading-tight lg:text-5xl">Review your order</h1>
      <WhenLoaded><Review onCart={onCart} /></WhenLoaded>
    </div>
  )
}

function Review({ onCart }: { onCart: () => void }) {
  const { lines } = useCart()
  const { reload, savedAt } = useProducts()
  const offline = savedAt !== null
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const total = lines.reduce((sum, l) => sum + l.product.price_paisa * l.quantity, 0)
  const short = lines.some((l) => l.quantity > l.product.stock)

  /* Back from Khalti can bring this page back exactly as it was left, still waiting */
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false) }
    addEventListener('pageshow', back)
    return () => removeEventListener('pageshow', back)
  }, [])

  const pay = async () => {
    if (busy || short || offline) return
    setBusy(true)
    setProblem('')
    try {
      location.assign(await startPayment(lines, total))
    } catch (error) {
      setProblem(explainPayment(error))
      setBusy(false)
      reload() /* so the prices and stock below are today's */
    }
  }

  if (lines.length === 0) {
    return (
      <div className="mt-6 grid justify-items-start gap-4">
        <p>Your cart is empty, so there’s nothing to pay for.</p>
        <Button asChild><Link to="/">See all products</Link></Button>
      </div>
    )
  }
  return (
    <div className="mt-6 grid gap-4">
      <Card className="gap-0 px-4 py-0">
        <ul>
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="grid gap-1 border-b py-4">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <h2 className="font-sans font-bold wrap-anywhere">{product.name}</h2>
                <PriceTag paisa={product.price_paisa * quantity} />
              </div>
              <p className="text-sm text-muted-foreground">{quantity} × <PriceTag paisa={product.price_paisa} /></p>
              {quantity > product.stock && (
                <p className="text-destructive">{product.stock < 1 ? 'Sold out. Remove it from your cart to go on.' : `Only ${product.stock} left. Lower the quantity in your cart to go on.`}</p>
              )}
            </li>
          ))}
        </ul>
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 py-4 text-xl"><span>Total</span><PriceTag paisa={total} /></p>
      </Card>
      <p className="text-sm text-muted-foreground">This is a test payment on Khalti’s sandbox. No real money is taken.</p>
      {offline && <p>You can pay when you’re back online and we’ve checked today’s prices.</p>}
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      <div className="flex flex-col gap-2 md:flex-row">
        <Button aria-disabled={busy} disabled={short || offline} onClick={pay}>{busy ? 'Opening Khalti…' : 'Pay with Khalti'}</Button>
        <Button variant="outline" aria-haspopup="dialog" disabled={busy} onClick={onCart}>Change cart</Button>
      </div>
    </div>
  )
}
