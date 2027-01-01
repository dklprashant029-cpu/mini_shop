import { createClient } from '@supabase/supabase-js'

/* Both values are public by design; the database's own rules decide what each visitor may do */
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) console.error('Supabase settings are missing. Fill in .env.local (see .env.example), then restart.')

export const supabase = url && key ? createClient(url, key) : null

/** Supabase's own public settings say whether anonymous sign-ins are on. */
export async function allowsGuests(): Promise<boolean> {
  if (!url || !key) return false
  const answer = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, signal: AbortSignal.timeout(8000) })
  return answer.ok && (await answer.json()).external?.anonymous_users === true
}
