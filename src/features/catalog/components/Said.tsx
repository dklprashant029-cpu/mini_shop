import { Link } from 'react-router'
import { Stars } from '@/features/reviews/components/Stars'
import { fetchLatest, reviewDate } from '@/features/reviews/reviews'
import { useLoaded } from '@/lib/use-loaded'
import { useProducts } from '../products'
import { Section } from './Section'

/** The newest customer reviews, good or bad. Nothing until somebody has written one. */
export function Said() {
  const { products } = useProducts()
  /* Extra: if they can't be loaded, the home page does without */
  const { data = [] } = useLoaded('latest reviews', fetchLatest)
  const shown = data.flatMap((r) => { const product = products.find((p) => p.id === r.product_id); return product && r.comment ? [{ ...r, product }] : [] }).slice(0, 3)
  if (shown.length === 0) return null
  return (
    <Section title="What customers say">
      <div className="grid gap-4 md:grid-cols-3">
        {shown.map((r) => (
          <figure key={r.id} className="flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-4 shadow-card">
            <Stars rating={r.rating} />
            <blockquote className="line-clamp-5 wrap-anywhere">{r.comment}</blockquote>
            <figcaption className="mt-auto pt-2 text-sm text-muted-foreground wrap-anywhere">
              <span className="font-semibold text-foreground">{r.name}</span>{r.verified && ', bought it here'} · {reviewDate(r)}
              <Link to={`/product/${r.product.id}`} className="flex min-h-11 items-center text-brand underline underline-offset-4">{r.product.name}</Link>
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  )
}
