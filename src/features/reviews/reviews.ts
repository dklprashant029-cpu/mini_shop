import { supabase } from '@/lib/supabase'

/*
 * The database decides who may write or delete a review (supabase/006-reviews-and-dashboard.sql).
 * It never gives out which account wrote one, only the name the customer chose to show.
 */

export type Review = {
  id: string
  product_id: string
  name: string
  rating: number
  comment: string
  /** Whether the customer had paid for the product when they wrote it */
  verified: boolean
  created_at: string
}

export type Rating = { average: number; total: number }

function shop() {
  if (!supabase) throw new Error('Supabase is not set up')
  return supabase
}

const wait = () => AbortSignal.timeout(15000)

/** The newest 50 reviews of a product. */
export async function fetchReviews(product: string) {
  const { data, error } = await shop().from('reviews').select('id, product_id, name, rating, comment, verified, created_at')
    .eq('product_id', product).order('created_at', { ascending: false }).limit(50).abortSignal(wait()).returns<Review[]>()
  if (error) throw error
  return data
}

/** The newest reviews of any product, for the home page. */
export async function fetchLatest() {
  const { data, error } = await shop().from('reviews').select('id, product_id, name, rating, comment, verified, created_at')
    .order('created_at', { ascending: false }).limit(12).abortSignal(wait()).returns<Review[]>()
  if (error) throw error
  return data
}

/** The average rating of every reviewed product, by product ID. */
export async function fetchRatings(): Promise<Record<string, Rating>> {
  const { data, error } = await shop().from('product_ratings').select('product_id, average, total').abortSignal(wait()).returns<(Rating & { product_id: string })[]>()
  if (error) throw error
  return Object.fromEntries(data.map((r) => [r.product_id, r]))
}

/** The ID of the signed-in customer's own review, or null. */
export async function fetchMine(product: string): Promise<string | null> {
  const { data, error } = await shop().rpc('my_review', { reviewed: product }).abortSignal(wait())
  if (error) throw error
  return data
}

/** Its message is written for the customer. */
export class ReviewError extends Error {}

export async function saveReview(product: string, { name, rating, comment }: Pick<Review, 'name' | 'rating' | 'comment'>) {
  const { error } = await shop().rpc('save_review', { reviewed: product, shown_name: name, stars: rating, words: comment }).abortSignal(wait())
  if (!error) return
  console.warn('Review was not saved:', error)
  if (!error.code) throw new ReviewError('We couldn’t reach the shop. Check your internet connection, then try again.')
  if (error.code === '42501' || error.code === 'PGRST301') throw new ReviewError('Please sign in again, then save your review.')
  if (error.message === 'unavailable') throw new ReviewError('This product isn’t in the shop any more, so it can’t be reviewed.')
  if (error.message === 'own_product') throw new ReviewError('This is your own product, so you can’t review it.')
  throw new ReviewError('Your review couldn’t be saved. Please try again.')
}

export async function deleteReview(id: string) {
  const { data, error } = await shop().rpc('delete_review', { unwanted: id }).abortSignal(wait())
  if (error) {
    console.warn('Review was not deleted:', error)
    if (!error.code) throw new ReviewError('We couldn’t reach the shop. Check your internet connection, then try again.')
    throw new ReviewError('The review couldn’t be deleted. Please try again.')
  }
  if (!data) throw new ReviewError('Nothing was deleted. The review may already be gone: refresh the page to check.')
}

export const reviewDate = ({ created_at }: Pick<Review, 'created_at'>) =>
  new Date(created_at).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kathmandu' })
