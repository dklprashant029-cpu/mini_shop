import { useCart } from '@/features/cart/cart'
import { fetchRatings } from '@/features/reviews/reviews'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { ProductCard } from './components/ProductCard'
import { useProducts, WhenLoaded } from './products'

export function CataloguePage() {
  const { add } = useCart()
  const { products } = useProducts()
  /* Extra: without it, the cards simply leave reviews out */
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  useTitle()
  return (
    <>
      <h1 className="text-2xl font-bold lg:text-4xl">Our products</h1>
      <WhenLoaded>
        {products.length === 0 ? (
          <p className="mt-6">There is nothing in the shop right now. Please check back later.</p>
        ) : (
          <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.id}><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>
            ))}
          </ul>
        )}
      </WhenLoaded>
    </>
  )
}
