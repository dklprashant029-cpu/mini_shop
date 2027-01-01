import { useCart } from '@/features/cart/cart'
import { fetchRatings } from '@/features/reviews/reviews'
import { useSaved } from '@/features/saved/saved'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { GoodToKnow } from './components/GoodToKnow'
import { Hero } from './components/Hero'
import { ProductCard } from './components/ProductCard'
import { ShopBy } from './components/ShopBy'
import { ProductRow } from './components/ProductRow'
import { pick, useProducts, WhenLoaded } from './products'

export function CataloguePage() {
  const { add } = useCart()
  const { products } = useProducts()
  const { seen } = useSaved()
  /* Extra: without it, the cards simply leave reviews out */
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  useTitle()
  return (
    <>
      <Hero />
      <WhenLoaded>
        {products.length === 0 ? (
          <p className="mt-6">There is nothing in the shop right now. Please check back later.</p>
        ) : (
          <>
          <ShopBy />
          <ul id="products" tabIndex={-1} aria-label="Products" className="mt-6 grid scroll-mt-4 gap-6 outline-none lg:scroll-mt-24 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.id}><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>
            ))}
          </ul>
          <ProductRow title="Recently viewed" products={pick(products, seen)} ratings={ratings} />
          </>
        )}
        <GoodToKnow />
      </WhenLoaded>
    </>
  )
}
