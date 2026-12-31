import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useIsAdmin, Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { useProducts } from '@/features/catalog/products'
import { useLoaded } from '@/lib/use-loaded'
import { DeleteReview } from './components/DeleteReview'
import { ReviewForm } from './components/ReviewForm'
import { RatingLine, Stars } from './components/Stars'
import { fetchMine, fetchReviews, reviewDate } from './reviews'

/** Everything about reviews on a product's page. Its own loading and errors never hide the product. */
export function ReviewsSection({ product }: { product: string }) {
  const { user } = useAuth()
  const { savedAt } = useProducts()
  const { pathname } = useLocation()
  const { data: isAdmin } = useIsAdmin()
  const [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const { data, failed, retry } = useLoaded(`${product} ${user?.id} ${version}`, async () => {
    const [reviews, mine] = await Promise.all([fetchReviews(product), user ? fetchMine(product) : null])
    return { reviews, mine }
  })

  /* The form or button that was used is gone, so keyboard users continue from the heading */
  const changed = (message: string) => {
    setEditing(false)
    setVersion((n) => n + 1)
    toast(message)
    setTimeout(() => heading.current?.focus({ preventScroll: true }))
  }

  const reviews = data?.reviews ?? []
  const mine = reviews.find((r) => r.id === data?.mine)
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1)

  return (
    <section aria-labelledby="reviews" className="mt-8 grid gap-6 border-t pt-6">
      <div className="grid gap-2">
        <h2 id="reviews" ref={heading} tabIndex={-1} className="scroll-mt-4 text-3xl lg:scroll-mt-28 outline-none">Reviews</h2>
        {reviews.length > 0 && <RatingLine average={Math.round(average * 10) / 10} total={reviews.length} />}
      </div>
      {savedAt !== null ? <p>Reviews need an internet connection.</p>
        : !data ? <Waiting what="the reviews" failed={failed} retry={retry} />
        : (
          <>
            {reviews.length === 0 && <p>No reviews yet. {user ? 'Be the first to write one.' : 'Sign in to write the first one.'}</p>}
            {!user ? <Button asChild variant="outline" className="justify-self-start"><Link to="/login" state={{ from: pathname }}>Sign in to write a review</Link></Button>
              : editing || !data.mine ? <ReviewForm key={mine?.id ?? 'new'} product={product} was={mine} onSaved={() => changed(mine ? 'Your review was changed' : 'Thank you for your review')} onCancel={mine ? () => setEditing(false) : undefined} />
              : null}
            {reviews.length > 0 && (
              <ul className="grid gap-4 md:grid-cols-2">
                {reviews.map((r) => (
                  <li key={r.id}>
                    <Card className="h-full gap-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="min-w-0 font-bold wrap-anywhere">{r.name}{r.id === data.mine && ' (you)'}</h3>
                        <Stars rating={r.rating} />
                      </div>
                      <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <time dateTime={r.created_at}>{reviewDate(r)}</time>
                        {r.verified && <Badge className="bg-success/10 text-success">Bought here</Badge>}
                      </p>
                      {r.comment && <p className="whitespace-pre-line wrap-anywhere">{r.comment}</p>}
                      {(r.id === data.mine || isAdmin) && !(r.id === data.mine && editing) && (
                        <div className="mt-auto flex flex-wrap gap-2 pt-2">
                          {r.id === data.mine && <Button variant="outline" onClick={() => setEditing(true)}>Change my review</Button>}
                          <DeleteReview review={r} mine={r.id === data.mine} onDeleted={() => changed('Review deleted')} />
                        </div>
                      )}
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
    </section>
  )
}
