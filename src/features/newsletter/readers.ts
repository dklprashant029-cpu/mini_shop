import { supabase } from '@/lib/supabase'

/* Only keeps addresses: nothing is sent from the shop. The list is for admins (supabase/017-shopping.sql). */

export type Reader = { email: string; created_at: string }

function shop() {
  if (!supabase) throw new Error('Supabase is not set up')
  return supabase
}
const wait = () => AbortSignal.timeout(15000)

/** Returns what went wrong, in words, or nothing. Never says whether the address was already there. */
export async function joinNewsletter(mail: string) {
  const { error } = await shop().rpc('join_newsletter', { mail }).abortSignal(wait())
  if (!error) return ''
  console.warn('The address was not added:', error)
  if (error.message === 'email') return 'Write an email address, for example name@example.com.'
  if (error.message === 'busy') return 'Too many people are signing up just now. Please try again in an hour.'
  return error.code ? 'That didn’t work. Please try again.' : 'We couldn’t reach the shop. Check your internet connection, then try again.'
}

export async function fetchReaders(): Promise<Reader[]> {
  const { data, error } = await shop().rpc('newsletter_list').abortSignal(wait())
  if (error) throw error
  return data
}

export async function removeReader(mail: string) {
  const { error } = await shop().rpc('leave_newsletter', { mail }).abortSignal(wait())
  if (error) throw error
}
