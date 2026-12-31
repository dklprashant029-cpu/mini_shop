import type { CartLine } from '@/features/cart/cart'
import type { OrderStatus } from '@/features/orders/orders'
import { supabase } from '@/lib/supabase'

/** What api/payment.ts answers when it refuses, or `offline` when there was no answer. */
export class PaymentError extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

async function ask<T>(body: object): Promise<T> {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token
  if (!token) throw new PaymentError('sign_in')
  let response: Response
  try {
    response = await fetch('/api/payment', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(40000),
    })
  } catch {
    throw new PaymentError('offline')
  }
  const answer = await response.json().catch(() => ({}))
  if (!response.ok) throw new PaymentError(answer.error ?? 'failed')
  return answer
}

/** Saves the order and returns Khalti's payment page. The server checks the total against its own prices. */
export async function startPayment(lines: CartLine[], total: number) {
  const items = lines.map((l) => ({ id: l.product.id, quantity: l.quantity }))
  return (await ask<{ payment_url: string }>({ action: 'start', items, total_paisa: total })).payment_url
}

/** Asks the server to check with Khalti. Null if this customer has no such order. */
export async function verifyPayment(orderId: string) {
  try {
    return (await ask<{ status: OrderStatus }>({ action: 'verify', order_id: orderId })).status
  } catch (error) {
    if (error instanceof PaymentError && error.code === 'not_found') return null
    throw error
  }
}

export function explainPayment(error: unknown) {
  switch (error instanceof PaymentError ? error.code : '') {
    case 'changed': return 'A price has changed. Check the new total below, then try again.'
    case 'unavailable': return 'Something in your cart has just sold out or run low. Check your cart, then try again.'
    case 'too_small': return 'Khalti needs an order of more than NPR 10.'
    case 'sign_in': return 'You’ve been signed out. Sign in again to pay.'
    case 'khalti': return 'We couldn’t reach Khalti, so nothing was paid. Please try again in a few minutes.'
    case 'not_ready': return 'Payments aren’t set up yet, so you can’t place an order.'
    case 'offline': return 'We couldn’t reach the shop. Check your internet connection, then try again.'
  }
  return 'We couldn’t start the payment, so nothing was paid. Please try again.'
}
