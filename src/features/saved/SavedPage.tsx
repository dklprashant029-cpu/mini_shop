import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { ProductCard } from '@/features/catalog/components/ProductCard'
import { ProductRow } from '@/features/catalog/components/ProductRow'
import { pick, useProducts, WhenLoaded } from '@/features/catalog/products'
import { fetchRatings } from '@/features/reviews/reviews'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { useSaved } from './saved'

/** Today's price and stock of everything saved. Products no longer sold are left out. */
export function SavedPage() {
  const { products } = useProducts()
  const { saved, seen, clearSeen } = useSaved()
  const before = pick(products, seen)
  const { add } = useCart()
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const list = pick(products, saved)
  useTitle('Saved products')
  return (
    <>
      <h1 className="text-2xl leading-tight lg:text-4xl">Saved products</h1>
      <WhenLoaded>
        {list.length === 0 ? (
          <div className="mt-6 grid justify-items-start gap-4">
            <p>Nothing saved yet. Press the heart on a product to keep it here for later.</p>
            <Button asChild><Link to="/shop">Browse products</Link></Button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-muted-foreground">Kept on this device until you sign out.</p>
            <ul aria-label="Saved products" className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
              {list.map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>)}
            </ul>
          </>
        )}
        <ProductRow title="Recently viewed" products={before} ratings={ratings} most={12} />
        {before.length > 0 && <Button variant="outline" className="mt-4" onClick={() => { clearSeen(); document.getElementById('main')?.focus({ preventScroll: true }) }}>Clear recently viewed</Button>}
      </WhenLoaded>
    </>
  )
}
