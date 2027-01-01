import { useRef } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { ProductRow } from '@/features/catalog/components/ProductRow'
import { pick, useProducts, WhenLoaded } from '@/features/catalog/products'
import { returnPolicy } from '@/features/catalog/shop-data'
import { useSaved } from '@/features/saved/saved'
import { useTitle } from '@/lib/use-title'
import { useCart } from './cart'
import { CartLines } from './components/CartLines'
import { CartSummary } from './components/CartSummary'

/** The whole cart on a page of its own, with room for what was saved for later. */
export function CartPage() {
  const { lines } = useCart()
  const { products, savedAt } = useProducts()
  const { saved } = useSaved()
  const title = useRef<HTMLHeadingElement>(null)
  const go = useNavigate()
  const later = pick(products, saved).filter((p) => !lines.some((l) => l.product === p))
  useTitle('Your cart')
  return (
    <>
      <h1 ref={title} tabIndex={-1} className="text-2xl leading-tight outline-none lg:text-4xl">Your cart</h1>
      <WhenLoaded>
        {lines.length === 0 ? (
          <div className="mt-6 grid justify-items-start gap-4">
            <p>Your cart is empty.</p>
            <Button asChild><Link to="/shop">Browse products</Link></Button>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start lg:gap-10">
            <CartLines links onRemove={() => title.current?.focus()} className="border-t" />
            <section aria-labelledby="sum" className="grid gap-4 rounded-lg border bg-card p-4 md:p-6 lg:sticky lg:top-24">
              <h2 id="sum" className="text-xl">Summary</h2>
              <CartSummary items={lines} offline={savedAt !== null} onCheckout={() => go('/checkout')} />
              {returnPolicy && <p className="text-sm text-muted-foreground">{returnPolicy}</p>}
            </section>
          </div>
        )}
        <ProductRow title="Saved for later" products={later} />
      </WhenLoaded>
    </>
  )
}
