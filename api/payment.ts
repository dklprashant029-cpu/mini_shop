import { createClient } from '@supabase/supabase-js'

/*
 * Places cash orders, and starts and verifies Khalti SANDBOX payments. Runs only on the server: it holds the secret keys.
 * The browser sends product IDs, quantities and the total it showed. Prices, stock and the
 * payment's result always come from the database and Khalti.
 */

const KHALTI = 'https://dev.khalti.com/api/v2/epayment/'
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const reply = (status: number, body: object) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const refuse = (status: number, error: string) => reply(status, { error })

type Json = Record<string, unknown>
type Item = { id: string; quantity: number }

function connect() {
  const { VITE_SUPABASE_URL: url, SUPABASE_SECRET_KEY: secret } = process.env
  return url && secret ? createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) : null
}
type Database = NonNullable<ReturnType<typeof connect>>

export async function POST(request: Request): Promise<Response> {
  const db = connect()
  if (!db) {
    console.error('Payment settings are missing: see .env.example')
    return refuse(503, 'not_ready')
  }

  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token) return refuse(401, 'sign_in')
  const { data, error } = await db.auth.getUser(token)
  if (error || !data.user) return refuse(401, 'sign_in')

  const body = await request.json().catch(() => null) as Json | null
  try {
    if (body?.action === 'cash') return await orderWithCash(db, data.user.id, body)
    const khaltiKey = process.env.KHALTI_SECRET_KEY
    if (!khaltiKey || !process.env.SHOP_URL) return refuse(503, 'not_ready')
    if (body?.action === 'start') return await start(db, khaltiKey, data.user.id, body)
    if (body?.action === 'verify') return await verify(db, khaltiKey, data.user.id, body)
  } catch (problem) {
    console.error('Payment step failed:', problem)
    return refuse(500, 'failed')
  }
  return refuse(400, 'bad_request')
}

/** Asks Khalti. It answers some ordinary results, such as Expired, with HTTP 400, so the body is read either way. */
async function khalti(key: string, path: 'initiate/' | 'lookup/', body: Json): Promise<Json | null> {
  try {
    const response = await fetch(KHALTI + path, {
      method: 'POST',
      headers: { authorization: `Key ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    const answer = await response.json() as Json
    if (!response.ok) console.warn('Khalti answered', response.status, answer.status ?? answer.error_key ?? answer.detail ?? '')
    return answer
  } catch (problem) {
    console.warn('Khalti could not be reached:', problem)
    return null
  }
}

function readItems(value: unknown): Item[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 50) return null
  const good = value.every((i) => typeof i?.id === 'string' && uuid.test(i.id) && Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 1000)
  return good ? value.map(({ id, quantity }) => ({ id, quantity })) : null
}

/** Checked again, and trimmed, by place_order in the database. */
function readDelivery({ recipient, phone, email, address }: Json) {
  const good = typeof recipient === 'string' && typeof phone === 'string' && typeof email === 'string' && typeof address === 'string'
  return good && recipient.length <= 200 && phone.length <= 20 && email.length <= 300 && address.length <= 1000
    ? { send_to: recipient, mobile: phone, mail: email, deliver_to: address } : null
}

/** What the browser asked for, or the reason it can't be used. */
function readOrder(body: Json) {
  const items = readItems(body.items)
  const total = body.total_paisa
  if (!items || !Number.isInteger(total) || (total as number) < 1 || (total as number) > 2147483647) return 'bad_request'
  const delivery = readDelivery(body)
  return delivery ? { wanted: items, expected_paisa: total as number, ...delivery } : 'address'
}

/** place_order refuses with one of these words when the customer can do something about it. */
const refusals: Record<string, number> = { unavailable: 409, changed: 409, too_many: 409, address: 400 }

/** Cash on delivery: the order is placed and the stock taken at once. `request_key` makes sending it twice harmless. */
async function orderWithCash(db: Database, userId: string, body: Json) {
  const order = readOrder(body)
  if (typeof order === 'string') return refuse(400, order)
  if (typeof body.request_key !== 'string' || !uuid.test(body.request_key)) return refuse(400, 'bad_request')
  const placed = await db.rpc('place_order', { buyer: userId, ...order, cash: true, request: body.request_key })
  if (!placed.error) return reply(200, { order_id: placed.data })
  const status = refusals[placed.error.message]
  if (status) return refuse(status, placed.error.message)
  throw placed.error
}

async function start(db: Database, key: string, userId: string, body: Json) {
  const order = readOrder(body)
  if (typeof order === 'string') return refuse(400, order)
  const total = order.expected_paisa
  /* Khalti's own minimum */
  if (total <= 1000) return refuse(400, 'too_small')

  const placed = await db.rpc('place_order', { buyer: userId, ...order, cash: false, request: null })
  if (placed.error) {
    const status = refusals[placed.error.message]
    if (status) return refuse(status, placed.error.message)
    throw placed.error
  }
  const id = placed.data as string

  const shop = new URL(process.env.SHOP_URL!).origin
  const answer = await khalti(key, 'initiate/', {
    return_url: `${shop}/checkout/return`,
    website_url: shop,
    amount: total,
    purchase_order_id: id,
    purchase_order_name: `HimalayaTech Hub order ${id.slice(0, 8).toUpperCase()}`,
  })
  const { pidx, payment_url: url } = answer ?? {}
  if (typeof pidx === 'string' && pidx && typeof url === 'string' && isKhalti(url)) {
    const saved = await db.from('orders').update({ pidx }).eq('id', id)
    if (!saved.error) return reply(200, { payment_url: url })
    console.error('The payment ID was not saved:', saved.error)
  }
  /* The buyer never got a payment link, so this order can't be paid */
  await db.from('orders').update({ status: 'failed' }).eq('id', id).eq('status', 'pending')
  return refuse(502, 'khalti')
}

function isKhalti(address: string) {
  if (!URL.canParse(address)) return false
  const { protocol, hostname } = new URL(address)
  return protocol === 'https:' && hostname.endsWith('.khalti.com')
}

/** The order, only if this customer made it. */
async function findOrder(db: Database, userId: string, id: unknown) {
  if (typeof id !== 'string' || !uuid.test(id)) return null
  const { data, error } = await db.from('orders').select('id, total_paisa, status, pidx').eq('id', id).eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data
}

async function verify(db: Database, key: string, userId: string, body: Json) {
  const order = await findOrder(db, userId, body.order_id)
  if (!order) return refuse(404, 'not_found')
  const id = order.id
  if (order.status !== 'pending' || !order.pidx) return reply(200, { status: order.status })

  const answer = await khalti(key, 'lookup/', { pidx: order.pidx })
  if (!answer) return refuse(502, 'khalti')
  if (answer.pidx !== order.pidx) return reply(200, { status: 'pending' })

  if (answer.status === 'Completed') {
    const transaction = answer.transaction_id
    if (answer.total_amount !== order.total_paisa || typeof transaction !== 'string' || !transaction) {
      console.error('Khalti’s amount or transaction does not match order', id)
      return reply(200, { status: 'pending' })
    }
    const settled = await db.rpc('settle_order', {
      paid_order: id, paid_pidx: order.pidx, paid_transaction: transaction, paid_paisa: answer.total_amount,
    })
    if (settled.error) throw settled.error
    return reply(200, { status: settled.data })
  }
  if (answer.status === 'Expired' || answer.status === 'User canceled') {
    const { error: unsaved } = await db.from('orders').update({ status: 'failed' }).eq('id', id).eq('status', 'pending')
    if (unsaved) throw unsaved
    return reply(200, { status: 'failed' })
  }
  /* Pending, Initiated, Refunded and anything new: not paid, but not certain either */
  return reply(200, { status: 'pending' })
}
