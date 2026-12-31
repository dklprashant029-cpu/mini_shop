import { Star } from 'lucide-react'
import type { Rating } from '../reviews'

/** Five stars, read out as one sentence. */
export function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex shrink-0 gap-0.5 text-primary">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= Math.round(rating) ? 'fill-current' : ''}`} aria-hidden="true" />)}
    </span>
  )
}

/** The average with the number of reviews, such as 4.5 (12). */
export function RatingLine({ average, total }: Rating) {
  return (
    <p className="flex items-center gap-2 text-sm">
      <Stars rating={average} />
      <span aria-hidden="true">{average.toFixed(1)} ({total})</span>
      <span className="sr-only">from {total} {total === 1 ? 'review' : 'reviews'}</span>
    </p>
  )
}
