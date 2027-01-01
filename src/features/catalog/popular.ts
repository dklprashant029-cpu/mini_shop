import { supabase } from '@/lib/supabase'
import { useLoaded } from '@/lib/use-loaded'

/** Product IDs from real orders. A list stays empty until there have been a few sales (popular_products in supabase/017-shopping.sql). */
type Popular = { best: string[]; trending: string[]; together: Record<string, string[]> }
const nothing: Popular = { best: [], trending: [], together: {} }

/** Extra: if it can't be loaded, the pages do without. */
export function usePopular() {
  return useLoaded('popular', async (): Promise<Popular> => {
    if (!supabase) return nothing
    const { data, error } = await supabase.rpc('popular_products').abortSignal(AbortSignal.timeout(15000))
    if (error) throw error
    return { ...nothing, ...data }
  }).data ?? nothing
}
