import type { OrderItem } from '@/features/orders/orders'
import { call, db, wait } from './shops'

/*
 * Orders and money, from the functions in supabase/011-seller-orders.sql. The database gives a
 * seller only their own items, with the delivery details of the people who bought them.
 */

export type SoldOrder = { id: string; created_at: string; recipient: string; phone: string; address: string; email: string; needs_review: boolean; /** Paid in cash on delivery */ cash: boolean; state: OrderItem['state']; by_customer: boolean; /** On its way: the customer can’t cancel it any more */ sent: boolean; /** An item is waiting to be returned */ returning: boolean; items: OrderItem[] }
export type Payout = { id: string; paisa: number; note: string; created_at: string }
/** `sales_paisa` was paid online, to the owner. `cash_paisa` was collected by the seller */
export type Money = { sales_paisa: number; cash_paisa: number; commission_paisa: number; sent_paisa: number; owed_paisa: number; payouts: Payout[] }
/** Null where the person has no shop, or isn’t an admin */
export type Waiting = { shop: number | null; ours: number | null }
export type ShopMoney = Money & { id: string; name: string; phone: string }

async function read<T>(name: string): Promise<T> {
  const { data, error } = await db().rpc(name).abortSignal(wait())
  if (error) throw error
  return data
}

/** Null if the person has no shop. */
export const fetchMySales = () => read<(Money & { orders: SoldOrder[] }) | null>('my_shop_orders')
/** Orders for HimalayaTech Hub's own products. Admins only. */
export const fetchOurOrders = () => read<SoldOrder[]>('our_orders')
/** What every seller has sold and is owed. Admins only. */
export const fetchSellerMoney = () => read<{ commission_percent: number; shops: ShopMoney[] }>('seller_money')

/** Only how many cash orders are still to be delivered (supabase/013-waiting-orders.sql). */
export const fetchWaiting = () => read<Waiting>('waiting_orders')

/** Ends the cash order's items that are this seller's, or our own if `ours`. */
export const finishOrder = ({ id }: SoldOrder, ours: boolean, result: 'delivered' | 'cancelled') =>
  call('finish_order', { sold_order: id, ours, result }, 'The order couldn’t be saved. Please try again.')
/** Marks the same items as on their way. */
export const sendOrder = ({ id }: SoldOrder, ours: boolean) => call('send_order', { sold_order: id, ours }, 'The order couldn’t be saved. Please try again.')
/** Answers a customer's request to return one item, or ends it once the money is back. `words` is why not. */
export const answerReturn = ({ id }: OrderItem, ours: boolean, decision: 'accepted' | 'refused' | 'returned', words = '') =>
  call('answer_return', { item: id, ours, decision, words }, 'Your answer couldn’t be saved. Please try again.')
export const setCommission = (percent: number) => call('set_commission', { percent }, 'The commission couldn’t be saved. Please try again.')
export const recordPayout = (shop: ShopMoney, amount: number, words: string) =>
  call('record_payout', { seller: shop.id, amount, seen_owed: shop.owed_paisa, words }, 'The payment couldn’t be recorded. Please try again.')
export const removePayout = ({ id }: Payout) => call('remove_payout', { unwanted: id }, 'The payment couldn’t be removed. Please try again.')
