import { supabase } from '@/lib/supabase'

/*
 * The database decides who may open, change or approve a shop (supabase/008-shops.sql).
 * Only a shop's owner and admins can read it, because it holds a phone number.
 */

export type Shop = {
  id: string
  name: string
  description: string
  phone: string
  status: 'pending' | 'approved' | 'refused' | 'suspended'
  /** Why it was refused or suspended */
  reason: string
  /** Goes up each time the owner changes something */
  version: number
  created_at: string
}

const columns = 'id, name, description, phone, status, reason, version, created_at'

export function db() {
  if (!supabase) throw new Error('Supabase is not set up')
  return supabase
}

export const wait = () => AbortSignal.timeout(15000)

/** The person's own shop, or null. Admins can read every shop, so it asks for the owner by ID. */
export async function fetchMyShop(user: string) {
  const { data, error } = await db().from('shops').select(columns).eq('owner_id', user).abortSignal(wait()).maybeSingle<Shop>()
  if (error) throw error
  return data
}

/** Every shop, for admins. Those waiting for an answer come first, oldest first. */
export async function fetchShops() {
  const { data, error } = await db().from('shops').select(columns).order('created_at').abortSignal(wait()).returns<Shop[]>()
  if (error) throw error
  return data.sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
}

/** Its message is written for the person reading the page. */
export class ShopError extends Error {}

const words: Record<string, string> = {
  suspended: 'Your shop is suspended, so it can’t be changed.',
  name_locked: 'An approved shop keeps its name. Refresh the page to see the current one.',
  changed: 'Something has changed since you opened this page. Refresh it, then try again.',
  reason_needed: 'Write a reason first.',
  too_late: 'This order can’t be cancelled any more, because it has been sent or finished. Refresh the page to see what has happened to it.',
  return_over: 'This can’t be returned here any more. Refresh the page to see why.',
  note_needed: 'Write a few words about what is wrong, up to 500 letters.',
  too_much: 'That’s more than you owe this shop.',
}

export async function call(name: string, values: object, otherwise: string) {
  const { error } = await db().rpc(name, values).abortSignal(wait())
  if (!error) return
  console.warn('The shop was not saved:', error)
  if (!error.code) throw new ShopError('We couldn’t reach the shop. Check your internet connection, then try again.')
  if (error.code === '42501' || error.code === 'PGRST301') throw new ShopError('Please sign in again, then try once more.')
  if (error.code === '23505') throw new ShopError('Another shop already has that name. Please choose a different one.')
  throw new ShopError(words[error.message] ?? otherwise)
}

export const saveShop = ({ name, description, phone }: Pick<Shop, 'name' | 'description' | 'phone'>) =>
  call('save_shop', { shop_name: name, about: description, mobile: phone }, 'Your shop couldn’t be saved. Please try again.')

export const decideShop = (shop: Shop, decision: Shop['status'], why = '') =>
  call('decide_shop', { shop: shop.id, seen_version: shop.version, decision, why }, 'That couldn’t be saved. Please try again.')

/** Ten digits starting 97 or 98, or null. Accepts spaces, dashes and +977. */
export function parseMobile(text: string) {
  const digits = text.replace(/[\s()-]/g, '').replace(/^(\+|00)?977(?=\d{10}$)/, '')
  return /^9[78]\d{8}$/.test(digits) ? digits : null
}
