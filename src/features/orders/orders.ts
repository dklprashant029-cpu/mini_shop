import { returnDays } from '@/features/catalog/shop-data'
import { supabase } from '@/lib/supabase'

/*
 * Read only: the browser can't write orders. The database gives each customer
 * only their own orders and items (supabase/schema.sql), whatever this asks for.
 */

/** The first three are for Khalti, the others for cash on delivery. */
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'placed' | 'delivered' | 'cancelled'

export const isCash = ({ status }: { status: OrderStatus }) => status === 'placed' || status === 'delivered' || status === 'cancelled'

/** One request for each item: asked, then refused or accepted, then returned once the money is back */
export type Return = { return_state: 'asked' | 'accepted' | 'refused' | 'returned' | null; return_reason: '' | 'damaged' | 'wrong'; /** From the customer */ return_note: string; /** Why the shop refused */ return_answer: string }

export const reasons = { damaged: 'It arrived damaged or doesn’t work', wrong: 'It isn’t what I ordered' }

/** The last moment to ask for a return, or null if this item can't be returned. */
export function returnBy({ state, delivered_at, return_state }: OrderItem) {
  if (state !== 'delivered' || !delivered_at || return_state) return null
  const last = new Date(Date.parse(delivered_at) + returnDays * 24 * 60 * 60 * 1000)
  return last > new Date() ? last : null
}

/** The name and price are the ones saved at the time of purchase, not today's. */
export type OrderItem = { id: string; product_name: string; unit_price_paisa: number; quantity: number; /** Used for cash orders: each shop finishes its own items */ state: 'open' | 'delivered' | 'cancelled'; /** Cancelled by the customer, not by the shop */ by_customer: boolean; /** When the shop sent it. Cash orders only */ sent_at: string | null; /** When the shop marked it as delivered */ delivered_at: string | null } & Return

export type Order = {
  id: string
  total_paisa: number
  status: OrderStatus
  transaction_id: string | null
  created_at: string
  /** Where it goes. Empty on orders made before checkout asked */
  recipient: string
  phone: string
  email: string
  address: string
  order_items: OrderItem[]
}

function orders() {
  if (!supabase) throw new Error('Supabase is not set up')
  return supabase
    .from('orders')
    .select('id, total_paisa, status, transaction_id, created_at, recipient, phone, email, address, order_items(id, product_name, unit_price_paisa, quantity, state, by_customer, sent_at, delivered_at, return_state, return_reason, return_note, return_answer)')
    .order('product_name', { referencedTable: 'order_items' })
    .abortSignal(AbortSignal.timeout(15000))
}

/** The signed-in customer's orders, newest first. */
export async function fetchOrders() {
  const { data, error } = await orders().order('created_at', { ascending: false }).returns<Order[]>()
  if (error) throw error
  return data
}

/** Null if there is no such order, or it belongs to someone else: the page can't tell which. */
export async function fetchOrder(id: string) {
  const { data, error } = await orders().eq('id', id).maybeSingle<Order>()
  if (error?.code === '22P02') return null /* the address doesn't hold a real ID */
  if (error) throw error
  return data
}

/** Nothing is left to send: every unfinished part is on its way. */
export const onTheWay = ({ status, order_items }: Order) => {
  const open = order_items.filter((i) => i.state === 'open')
  return status === 'placed' && open.length > 0 && open.every((i) => i.sent_at)
}

/** A short number to read out; the full ID stays in the address. */
export const orderNumber = ({ id }: Pick<Order, 'id'>) => id.slice(0, 8).toUpperCase()

/** The date and time in Nepal, wherever the phone is. */
export const orderDate = ({ created_at }: Pick<Order, 'created_at'>) =>
  new Date(created_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kathmandu' })
