import type { OrderStatus } from '@/features/orders/orders'
import type { Review } from '@/features/reviews/reviews'
import { supabase } from '@/lib/supabase'

type OrderLine = { id: string; total_paisa: number; status: OrderStatus; created_at: string }

export type Dashboard = {
  sales_paisa: number
  month_paisa: number
  paid: number
  pending: number
  reviews: number
  average: number | null
  /** Paid orders that couldn't be taken from stock */
  short_orders: OrderLine[]
  low_stock: { id: string; name: string; stock: number }[]
  best_sellers: { id: string; name: string; sold: number }[]
  recent_orders: OrderLine[]
  latest_reviews: (Review & { product_name: string })[]
}

/** The database answers only admins (admin_dashboard in supabase/006-reviews-and-dashboard.sql). */
export async function fetchDashboard(): Promise<Dashboard> {
  if (!supabase) throw new Error('Supabase is not set up')
  const { data, error } = await supabase.rpc('admin_dashboard').abortSignal(AbortSignal.timeout(15000))
  if (error) throw error
  return data
}
