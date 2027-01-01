import { Link } from 'react-router'
import { useCart } from '@/features/cart/cart'
import { fetchRatings } from '@/features/reviews/reviews'
import { useSaved } from '@/features/saved/saved'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { Hero } from './components/Hero'
import { Picks } from './components/Picks'
import { ProductCard } from './components/ProductCard'
import { ProductRow } from './components/ProductRow'
import { Promises } from './components/Promises'
import { Said } from './components/Said'
import { Section } from './components/Section'
import { ShopBy } from './components/ShopBy'
import { isDeal, percentOff } from './details'
import { shopUrl } from './filters'
import { usePopular } from './popular'
import { pick, picked, useProducts, WhenLoaded } from './products'

/** The home page. Every part shows real products, prices and reviews, and disappears when there is nothing to show. */
export function CataloguePage() {
  useTitle()
  return (
    <>
      <Hero />
      <Promises />
      <WhenLoaded><Parts /></WhenLoaded>
    </>
  )
}

function Parts() {
  const { add } = useCart()
  const { products } = useProducts()
  const { seen } = useSaved()
  /* Extra: without it, the cards simply leave reviews out */
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const before = pick(products, seen)
  const newest = [...products].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8)
  const best = products.filter((p) => p.stock > 0 && (ratings?.[p.id]?.average ?? 0) >= 4).sort((a, b) => ratings![b.id].average - ratings![a.id].average || ratings![b.id].total - ratings![a.id].total)
  const deals = products.filter((p) => isDeal(p) && p.stock > 0).sort((a, b) => percentOff(b) - percentOff(a))
  const popular = usePopular()
  const sellers = pick(products, popular.best)
  const trending = pick(products, popular.trending).filter((p) => !sellers.slice(0, 4).includes(p))
  const brands = [...new Set(products.map((p) => p.brand).filter(Boolean))].sort()
  if (products.length === 0) return <p className="mt-6">There is nothing in the shop right now. Please check back later.</p>
  return (
    <>
      <ShopBy />
      {deals.length > 0 && (
        <Section title="Price drops" more={deals.length > 4 ? { to: shopUrl({ deal: true }), label: `See all ${deals.length}` } : undefined}>
          <ul aria-label="Price drops" className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
            {deals.slice(0, 4).map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>)}
          </ul>
        </Section>
      )}
      <ProductRow title="Best sellers" products={sellers} ratings={ratings} />
      <Section title="New in the shop" more={{ to: '/shop', label: products.length > newest.length ? `See all ${products.length} products` : 'Search and filter' }}>
        <ul aria-label="Products" className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
          {newest.map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>)}
        </ul>
      </Section>
      <Picks />
      <ProductRow title="Trending this month" products={trending} ratings={ratings} />
      {best.length > 1 && <ProductRow title="Highest rated by customers" products={best} ratings={ratings} />}
      {brands.length > 1 && (
        <Section title="Shop by brand">
          <div className="flex flex-wrap gap-2">
            {brands.slice(0, 12).map((b) => <Link key={b} to={shopUrl({ brand: [b] })} className="inline-flex min-h-11 items-center rounded-full border bg-card px-5 font-semibold wrap-anywhere hover:border-brand hover:text-brand">{b}</Link>)}
          </div>
        </Section>
      )}
      <Said />
      <ProductRow title="Recently viewed" products={before} ratings={ratings} />
      <ProductRow title="Because of what you looked at" products={picked(products, before)} ratings={ratings} />
    </>
  )
}
