import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { NotFoundPage } from '@/NotFoundPage'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { ReviewsSection } from '@/features/reviews/ReviewsSection'
import { useTitle } from '@/lib/use-title'
import { PriceTag } from './components/PriceTag'
import { SoldBy } from './components/SoldBy'
import { StockBadge } from './components/StockBadge'
import { useProducts, WhenLoaded } from './products'
import type { Product } from './types'

export function ProductPage() {
  const { id } = useParams()
  const { products } = useProducts()
  const product = products.find((p) => p.id === id)
  return <WhenLoaded>{product ? <Details product={product} /> : <NotFoundPage />}</WhenLoaded>
}

/** The heading takes the focus too, so keyboard and screen reader users arrive there as well. */
function showReviews() {
  const heading = document.getElementById('reviews')
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

function Details({ product }: { product: Product }) {
  const { add, lines } = useCart()
  useTitle(product.name)
  const inCart = lines.find((l) => l.product.id === product.id)?.quantity ?? 0
  const full = inCart >= product.stock
  return (
    <>
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />All products
      </Link>
      <div className="mt-2 grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="self-start rounded-lg border bg-muted p-2 shadow-card md:p-3"><img src={product.image_path} alt={product.image_alt} width={400} height={300} className="aspect-4/3 w-full rounded-md object-cover" /></div>
        <div className="flex flex-col items-start gap-4">
          <h1 className="text-3xl leading-tight wrap-anywhere lg:text-5xl">{product.name}</h1>
          <p className="text-2xl"><PriceTag paisa={product.price_paisa} /></p>
          <StockBadge stock={product.stock} />
          <SoldBy product={product} link />
          <p className="max-w-prose text-muted-foreground">{product.description}</p>
          <Button className="w-full md:w-auto md:px-8" disabled={full} onClick={() => add(product.id)}>
            {product.stock < 1 ? 'Sold out' : 'Add to cart'}
          </Button>
          <Button variant="outline" className="w-full md:w-auto md:px-8" onClick={showReviews}>Read or write a review</Button>
          <p role="status" className="text-muted-foreground">
            {inCart > 0 && (full ? `All ${product.stock} we have are in your cart.` : `${inCart} in your cart.`)}
          </p>
        </div>
      </div>
      <ReviewsSection key={product.id} product={product.id} />
    </>
  )
}
