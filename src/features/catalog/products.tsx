import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { keepPhotos, readSaved, saveCatalogue } from './offline'
import { complete, type Product, type Seller } from './types'

/** Rejects if the shop can't be reached, so the page can offer another try. */
async function fetchCatalogue(): Promise<{ products: Product[]; shops: Seller[] }> {
  if (!supabase) throw new Error('Supabase is not set up')
  if (!navigator.onLine) throw new Error('No internet connection')
  const openShops = supabase.rpc('open_shops').abortSignal(AbortSignal.timeout(15000))
  const list = supabase
    .from('products')
    .select('*') /* everything in this table is public */
    .eq('active', true)
    .order('name')
    .abortSignal(AbortSignal.timeout(15000))
    .returns<Product[]>()
  const [{ data, error }, open] = await Promise.all([list, openShops])
  if (error) throw error
  /* Without the shops we couldn't say who sells these */
  if (open.error && data.some((p) => p.shop_id)) throw open.error
  const shops: Seller[] = open.data ?? []
  /* Admins are also given a suspended shop's products. They should see the same shop as customers */
  const products = data.map(complete).filter((p) => !p.shop_id || shops.some((s) => s.id === p.shop_id))
  return { products: products.map((p) => ({ ...p, image_path: photoUrl(p.image_path), more_photos: p.more_photos.map(photoUrl) })), shops }
}

/** A path starting with / is a file in public/; anything else is an uploaded photo. */
export function photoUrl(path: string) {
  return path.startsWith('/') || !supabase ? path : supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}

/** `savedAt` is set while the shop can't be reached and these are the products saved on this device at that time. */
type Products = { products: Product[]; shops: Seller[]; savedAt: number | null; status: 'loading' | 'ready' | 'failed'; busy: boolean; retry: () => void; reload: () => void }

const ProductsContext = createContext<Products | null>(null)

export function useProducts() {
  const value = use(ProductsContext)
  if (!value) throw new Error('useProducts must be used inside ProductsProvider')
  return value
}

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [shops, setShops] = useState<Seller[]>([])
  const [savedAt, setSavedAt] = useState<number | null>(null)
  const [status, setStatus] = useState<Products['status']>('loading')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    let current = true
    fetchCatalogue()
      .then(
        ({ products: list, shops: open }) => {
          if (!current) return
          setProducts(list)
          setShops(open)
          setSavedAt(null)
          setStatus('ready')
          saveCatalogue(list, open)
          keepPhotos(list)
        },
        (error) => {
          if (!current) return
          console.warn('Products did not load:', error)
          const saved = readSaved()
          if (saved) { setProducts(saved.products.map(complete)); setShops(saved.shops ?? []); setSavedAt(saved.at) }
          setStatus(saved ? 'ready' : 'failed')
        },
      )
      .finally(() => { if (current) setBusy(false) })
    return () => { current = false }
  }, [attempt])

  /* After an admin's change: always asks again, even if an older request is still on its way */
  const reload = () => { setBusy(true); setAttempt((n) => n + 1) }
  const retry = () => { if (!busy) reload() }

  /* Losing the connection shows the saved products; getting it back fetches today's prices */
  useEffect(() => {
    addEventListener('online', reload)
    addEventListener('offline', reload)
    return () => { removeEventListener('online', reload); removeEventListener('offline', reload) }
  }, [])

  /* Browsers don't always say when the connection returns, so keep looking while saved products are shown */
  useEffect(() => {
    if (savedAt === null) return
    const look = () => { if (!document.hidden && navigator.onLine) reload() }
    const timer = setInterval(look, 20000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look) }
  }, [savedAt])

  return <ProductsContext value={{ products, shops, savedAt, status, busy, retry, reload }}>{children}</ProductsContext>
}

/** The products with these IDs, in that order. IDs no longer sold are skipped. */
export const pick = (products: Product[], ids: string[]) => ids.flatMap((id) => products.find((p) => p.id === id) ?? [])

/** Others of the same category, sold out ones last. Other choices of the same product aren't suggestions. */
export const alike = (product: Product, products: Product[]) =>
  others(product, products).filter((p) => p.category && p.category === product.category).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0))

/** Things of another kind that work with the same devices, the best fit first. Only what can be bought now. */
export function fits(product: Product, products: Product[]) {
  const shared = (p: Product) => p.works_with.filter((d) => product.works_with.includes(d)).length
  return others(product, products).filter((p) => p.stock > 0 && p.category !== product.category && shared(p) > 0).sort((a, b) => shared(b) - shared(a))
}

/** Not looked at yet, but of the kinds looked at most or for the same devices. In stock only. */
export function picked(products: Product[], seen: Product[]) {
  const score = (p: Product) => seen.filter((s) => s.category && s.category === p.category).length * 2 + seen.filter((s) => s.works_with.some((d) => p.works_with.includes(d))).length
  return products.filter((p) => p.stock > 0 && !seen.includes(p) && score(p) > 0).sort((a, b) => score(b) - score(a))
}

const others = (product: Product, products: Product[]) => products.filter((p) => p.id !== product.id && !(p.variant_group && p.variant_group === product.variant_group && p.shop_id === product.shop_id))

/** Shows its children once the products are here, and says what is happening until then. */
export function WhenLoaded({ children }: { children: ReactNode }) {
  const { status, busy, retry } = useProducts()
  if (status === 'ready') return children
  if (status === 'loading') return (
    <div className="mt-6">
      <p role="status">Loading products…</p>
      <div aria-hidden="true" className="mt-4 grid grid-cols-2 gap-2 motion-safe:animate-pulse md:grid-cols-3 md:gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <div key={n} className="overflow-hidden rounded-lg border bg-card"><div className="aspect-4/3 bg-muted" /><div className="grid gap-3 p-4"><div className="h-4 w-3/4 rounded-md bg-muted" /><div className="h-4 w-1/2 rounded-md bg-muted" /><div className="h-11 rounded-md bg-muted" /></div></div>
        ))}
      </div>
    </div>
  )
  return (
    <div className="mt-6 grid justify-items-start gap-4">
      <p role="alert">We couldn’t load the products. Check your internet connection, then try again.</p>
      <Button aria-disabled={busy} onClick={retry}>{busy ? 'Trying…' : 'Try again'}</Button>
    </div>
  )
}
