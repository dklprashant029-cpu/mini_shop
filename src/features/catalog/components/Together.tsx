import { useId } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { cardSizes, smaller } from '../details'
import { usePopular } from '../popular'
import { pick, useProducts } from '../products'
import type { Product } from '../types'
import { PriceTag } from './PriceTag'

/** What people really ordered with this product. Nothing until it has happened a few times. */
export function Together({ product }: { product: Product }) {
  const { products } = useProducts()
  const { add } = useCart()
  const { together } = usePopular()
  const id = useId()
  const others = pick(products, together[product.id] ?? []).filter((p) => p.stock > 0).slice(0, 2)
  if (others.length === 0 || product.stock < 1) return null
  const all = [product, ...others]
  return (
    <section aria-labelledby={id} className="mt-10 lg:mt-14">
      <h2 id={id} className="text-2xl lg:text-3xl">Frequently bought together</h2>
      <div className="mt-4 grid gap-4 rounded-lg border bg-card p-4 shadow-card md:grid-cols-[1fr_auto] md:items-center md:gap-8 md:p-6">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {all.map((p) => (
            <li key={p.id} className="min-w-0">
              <img src={p.image_path} srcSet={smaller(p.image_path)} sizes={cardSizes} alt="" width={400} height={300} loading="lazy" className="aspect-4/3 w-full rounded-md bg-muted object-cover" />
              {p === product ? <p className="mt-2 font-semibold wrap-anywhere">This: {p.name}</p> : <Link to={`/product/${p.id}`} className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 wrap-anywhere hover:underline">{p.name}</Link>}
              <p><PriceTag paisa={p.price_paisa} /></p>
            </li>
          ))}
        </ul>
        <div className="grid gap-2">
          <p>Together <PriceTag paisa={all.reduce((sum, p) => sum + p.price_paisa, 0)} /></p>
          <Button onClick={() => all.forEach((p) => add(p.id))}>Add all {all.length} to cart</Button>
        </div>
      </div>
    </section>
  )
}
