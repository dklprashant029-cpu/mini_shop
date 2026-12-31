import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import type { Product } from './types'

/** Rejects if the shop can't be reached, so the page can offer another try. */
async function fetchProducts(): Promise<Product[]> {
  if (!supabase) throw new Error('Supabase is not set up')
  const { data, error } = await supabase
    .from('products')
    .select('id, name, description, price_paisa, stock, image_path, image_alt, active')
    .eq('active', true)
    .order('name')
    .abortSignal(AbortSignal.timeout(15000))
    .returns<Product[]>()
  if (error) throw error
  return data.map((p) => ({ ...p, image_path: photoUrl(p.image_path) }))
}

/** A path starting with / is a file in public/; anything else is an uploaded photo. */
export function photoUrl(path: string) {
  return path.startsWith('/') || !supabase ? path : supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}

type Products = { products: Product[]; status: 'loading' | 'ready' | 'failed'; busy: boolean; retry: () => void; reload: () => void }

const ProductsContext = createContext<Products | null>(null)

export function useProducts() {
  const value = use(ProductsContext)
  if (!value) throw new Error('useProducts must be used inside ProductsProvider')
  return value
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<Products['status']>('loading')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    let current = true
    fetchProducts()
      .then(
        (list) => { if (current) { setProducts(list); setStatus('ready') } },
        (error) => { if (current) { console.warn('Products did not load:', error); setStatus('failed') } },
      )
      .finally(() => { if (current) setBusy(false) })
    return () => { current = false }
  }, [attempt])

  /* After an admin's change: always asks again, even if an older request is still on its way */
  const reload = () => { setBusy(true); setAttempt((n) => n + 1) }
  const retry = () => { if (!busy) reload() }
  return <ProductsContext value={{ products, status, busy, retry, reload }}>{children}</ProductsContext>
}

/** Shows its children once the products are here, and says what is happening until then. */
export function WhenLoaded({ children }: { children: ReactNode }) {
  const { status, busy, retry } = useProducts()
  if (status === 'ready') return children
  if (status === 'loading') return <p role="status" className="mt-6">Loading products…</p>
  return (
    <div className="mt-6 grid justify-items-start gap-4">
      <p role="alert">We couldn’t load the products. Check your internet connection, then try again.</p>
      <Button aria-disabled={busy} onClick={retry}>{busy ? 'Trying…' : 'Try again'}</Button>
    </div>
  )
}
