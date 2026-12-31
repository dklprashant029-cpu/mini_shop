import { createClient } from '@supabase/supabase-js'

/* Both values are public by design; the database's own rules decide what each visitor may do */
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) console.error('Supabase settings are missing. Fill in .env.local (see .env.example), then restart.')

export const supabase = url && key ? createClient(url, key) : null
