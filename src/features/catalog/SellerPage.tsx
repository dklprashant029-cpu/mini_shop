import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { NotFoundPage } from '@/NotFoundPage'
import { useCart } from '@/features/cart/cart'
import { fetchRatings } from '@/features/reviews/reviews'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { ProductCard } from './components/ProductCard'
import { useProducts, WhenLoaded } from './products'
import type { Seller } from './types'

/** One seller's page, open to everyone: what they say about their shop, and their products. */
export function SellerPage() {
  const { id } = useParams()
  const { shops } = useProducts()
  const seller = shops.find((s) => s.id === id)
  return <WhenLoaded>{seller ? <Details seller={seller} /> : <NotFoundPage />}</WhenLoaded>
}

function Details({ seller }: { seller: Seller }) {
  const { products } = useProducts()
  const { add } = useCart()
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const theirs = products.filter((p) => p.shop_id === seller.id)
  useTitle(seller.name)
  return (
    <>
      <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />All products
      </Link>
      <h1 className="mt-2 text-2xl leading-tight wrap-anywhere lg:text-4xl">{seller.name}</h1>
      <p className="mt-4 max-w-prose whitespace-pre-line text-muted-foreground wrap-anywhere">{seller.description}</p>
      <p className="mt-6 font-bold">{theirs.length === 0 ? 'This shop hasn’t added any products yet.' : `${theirs.length} ${theirs.length === 1 ? 'product' : 'products'}`}</p>
      <ul aria-label="Products" className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {theirs.map((p) => <li key={p.id} className="min-w-0"><ProductCard product={p} rating={ratings && (ratings[p.id] ?? null)} onAdd={add} /></li>)}
      </ul>
    </>
  )
}
