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

/** Who gets the order. The phone is ten digits, from parseMobile. */
export type Delivery = { recipient: string; phone: string; email: string; address: string }

/** Online payment is hidden until VITE_ONLINE_PAYMENT is "on", which also needs KHALTI_SECRET_KEY on the server. */
export const onlinePayment = import.meta.env.VITE_ONLINE_PAYMENT === 'on'

const UNANSWERED = 'shop-unanswered'

/**
 * Remembers on this device that an order was sent and not answered yet, and how it is paid. The cart
 * is still full after a refresh, so this is how the checkout knows to warn before a second order.
 */
export const unanswered = {
  read: () => { try { return localStorage.getItem(UNANSWERED) } catch { return null } },
  set: (how: 'cash' | 'online') => { try { localStorage.setItem(UNANSWERED, how) } catch { /* storage can be unavailable */ } },
  done: () => { try { localStorage.removeItem(UNANSWERED) } catch { /* storage can be unavailable */ } },
}

const itemsOf = (lines: CartLine[]) => lines.map((l) => ({ id: l.product.id, quantity: l.quantity }))

/** A random UUID. crypto.randomUUID is missing when the shop is opened over plain HTTP, as on a phone during development. */
export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')
}

/** Places a cash order and returns its ID. Sending the same key again returns the same order. */
export async function orderWithCash(lines: CartLine[], total: number, delivery: Delivery, key: string) {
  return (await ask<{ order_id: string }>({ action: 'cash', items: itemsOf(lines), total_paisa: total, request_key: key, ...delivery })).order_id
}

/** Saves the order and returns Khalti's payment page. The server checks the total against its own prices. */
export async function startPayment(lines: CartLine[], total: number, delivery: Delivery) {
  return (await ask<{ payment_url: string }>({ action: 'start', items: itemsOf(lines), total_paisa: total, ...delivery })).payment_url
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

/** `cash` is for an order without online payment. */
export function explainPayment(error: unknown, cash = false) {
  switch (error instanceof PaymentError ? error.code : '') {
    case 'changed': return 'A price has changed. Check the new total below, then try again.'
    case 'unavailable': return 'Something in your cart has just sold out or run low. Check your cart, then try again.'
    case 'too_small': return 'Khalti needs an order of more than NPR 10.'
    case 'address': return 'Check the name, mobile number, email and address, then try again.'
    case 'too_many': return 'There are already 5 cash orders on the way to you. You can order again once one of them has arrived.'
    case 'sign_in': return 'You’ve been signed out. Sign in again to go on.'
    case 'khalti': return 'We couldn’t reach Khalti, so nothing was paid. Please try again in a few minutes.'
    case 'not_ready': return cash ? 'The shop can’t take orders right now. Please try again later.' : 'Payments aren’t set up yet, so you can’t place an order.'
    case 'offline': return cash ? 'We lost the connection, so we don’t know if your order was placed. Try again without changing anything: it can’t be ordered twice.' : 'We couldn’t reach the shop. Check your internet connection, then try again.'
  }
  if (cash) return 'We couldn’t place your order. Please try again.'
  return 'We couldn’t start the payment, so nothing was paid. Please try again.'
}
