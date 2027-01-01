import { useId } from 'react'
import { Link } from 'react-router'
import { RatingLine } from '@/features/reviews/components/Stars'
import type { Rating } from '@/features/reviews/reviews'
import type { Product } from '../types'
import { cardSizes, smaller } from '../details'
import { Price } from './Price'
import { StockBadge } from './StockBadge'

/** Up to four small cards under a heading, such as "You may also like". Nothing at all without products. */
export function ProductRow({ title, products, ratings }: { title: string; products: Product[]; ratings?: Record<string, Rating> }) {
  const id = useId()
  if (products.length === 0) return null
  return (
    <section aria-labelledby={id} className="mt-10 lg:mt-14">
      <h2 id={id} className="text-2xl lg:text-3xl">{title}</h2>
      <ul className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
        {products.slice(0, 4).map((p) => (
          <li key={p.id} className="min-w-0">
            <Link to={`/product/${p.id}`} className="group flex h-full flex-col gap-2 overflow-hidden rounded-lg border bg-card pb-2 shadow-card transition-shadow hover:shadow-lift">
              <img src={p.image_path} srcSet={smaller(p.image_path)} sizes={cardSizes} alt="" width={400} height={300} loading="lazy" className="aspect-4/3 w-full bg-muted object-cover" />
              <span className="px-3 pt-1 leading-snug font-semibold wrap-anywhere">{p.name}</span>
              {ratings?.[p.id] && <span className="px-3"><RatingLine {...ratings[p.id]} /></span>}
              <span className="mt-auto flex flex-wrap items-center gap-2 px-3 pb-1"><Price product={p} />{p.stock < 1 && <StockBadge stock={0} />}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
