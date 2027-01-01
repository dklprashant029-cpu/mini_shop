import { Outlet } from 'react-router'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth'
import { complete, type Product } from '@/features/catalog/types'
import { supabase } from '@/lib/supabase'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'

/*
 * Everything here only decides what to show. The database and photo storage check the
 * admin role themselves (supabase/schema.sql), so a customer who skips these pages is still refused.
 */

function shop() {
  if (!supabase) throw new Error('Supabase is not set up')
  return supabase
}

export function useIsAdmin() {
  const { user } = useAuth()
  const id = user?.id ?? ''
  return useLoaded(id, async () => {
    if (!id) return false
    const { data, error } = await shop().from('profiles').select('role').eq('id', id).abortSignal(AbortSignal.timeout(15000)).maybeSingle()
    if (error) throw error
    return data?.role === 'admin'
  })
}

export function RequireAdmin() {
  const { loading, failed, data, retry } = useIsAdmin()
  if (loading || failed) return <Waiting what="your account" failed={failed} retry={retry} />
  return data ? <Outlet /> : <NotAdmin />
}

function NotAdmin() {
  const { user } = useAuth()
  useTitle('Shop owner only')
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-3xl leading-tight lg:text-5xl">This page is for the shop’s owner</h1>
      <p className="wrap-anywhere">You’re signed in as <strong>{user?.email}</strong>, which can’t change products.</p>
    </div>
  )
}

export function Waiting({ what, failed, retry }: { what: string; failed: boolean; retry: () => void }) {
  if (!failed) return <p role="status">Loading {what}…</p>
  return (
    <div className="grid justify-items-start gap-4">
      <p role="alert">We couldn’t load {what}. Check your internet connection, then try again.</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  )
}

/** Where the product screens are being used: by an admin for every product, or by a seller for one shop. */
export type Area = { base: string; list: string; title: string; shop?: string }
export const adminArea: Area = { base: '/admin', list: '/admin', title: 'Manage products' }

/** Every product, or every one of a shop's, hidden ones too. Here image_path stays as it is stored. */
export async function fetchAll(seller?: string) {
  const all = shop().from('products').select('*')
  const { data, error } = await (seller ? all.eq('shop_id', seller) : all).order('name').abortSignal(AbortSignal.timeout(15000)).returns<Product[]>()
  if (error) throw error
  return data.map(complete)
}

export async function fetchOne(id: string, seller?: string) {
  const one = shop().from('products').select('*').eq('id', id)
  const { data, error } = await (seller ? one.eq('shop_id', seller) : one).abortSignal(AbortSignal.timeout(15000)).maybeSingle<Product>()
  if (error?.code === '22P02') return null /* the address doesn't hold a real ID */
  if (error) throw error
  return data && complete(data)
}

export type Details = Omit<Product, 'id' | 'image_path' | 'created_at' | 'shop_id' | 'more_photos'>

/** Its message is written for the admin or seller. */
export class SaveError extends Error {}

/** Adds a product, or saves only what changed, so an old form can't undo a newer stock number. */
export async function saveProduct(was: Product | null, details: Details, photo: Blob | null, extras: (string | Blob)[], seller?: string) {
  const change: Partial<Product> = was
    ? Object.fromEntries(Object.entries(details).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(was[k as keyof Details])))
    : { ...details, ...(seller && { shop_id: seller }) }
  /* A shop's photos are in its own folder, also when an admin changes one */
  const owner = was ? was.shop_id : seller
  const photos = shop().storage.from('product-images')
  const uploaded: string[] = []
  const upload = async (picture: Blob) => {
    const path = `${owner ? `${owner}/` : ''}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
    const { error } = await photos.upload(path, picture, { contentType: 'image/jpeg', cacheControl: '31536000' })
    if (error) {
      console.warn('Photo was not uploaded:', error)
      if (uploaded.length > 0) await photos.remove(uploaded)
      throw new SaveError('The photo couldn’t be uploaded, so nothing was saved. Check your connection and that you’re still signed in, then try again.')
    }
    uploaded.push(path)
    return path
  }
  if (photo) change.image_path = await upload(photo)
  const more: string[] = []
  for (const extra of extras) more.push(typeof extra === 'string' ? extra : await upload(extra))
  if (JSON.stringify(more) !== JSON.stringify(was?.more_photos ?? [])) change.more_photos = more
  if (Object.keys(change).length === 0) return

  const table = shop().from('products')
  const { error } = await (was ? table.update(change).eq('id', was.id) : table.insert(change)).select('id').abortSignal(AbortSignal.timeout(15000)).single()
  if (error) {
    console.warn('Product was not saved:', error)
    /* Without a code there was no answer, so it may have been saved: keep the photo */
    if (!error.code) throw new SaveError('We lost the connection while saving. Look at the product list to see whether it was saved before you try again.')
    if (uploaded.length > 0) await photos.remove(uploaded)
    /* PGRST116: no row was changed. 42501: the database refused */
    if (error.code === 'PGRST116' || error.code === '42501') throw new SaveError('This account isn’t allowed to change that product, so nothing was saved.')
    throw new SaveError('The product couldn’t be saved. Please try again.')
  }
  /* Photos that aren't used any more. If this fails they only take up a little space */
  const unused = was ? [...(change.image_path ? [was.image_path] : []), ...was.more_photos.filter((path) => !more.includes(path))].filter((path) => !path.startsWith('/')) : []
  if (unused.length > 0) await photos.remove(unused)
}

/** Changes only the stock. Putting stock back works only while it is still 0, so it can't undo a newer number. */
export async function saveStock(id: string, stock: number) {
  let change = shop().from('products').update({ stock }).eq('id', id)
  if (stock > 0) change = change.eq('stock', 0)
  const { error } = await change.select('id').abortSignal(AbortSignal.timeout(15000)).single()
  if (!error) return
  console.warn('Stock was not changed:', error)
  if (!error.code) throw new SaveError('We lost the connection while saving. Refresh the page to see the stock before you try again.')
  if (error.code === '42501') throw new SaveError('This account isn’t allowed to change products.')
  if (error.code === 'PGRST116') throw new SaveError('Nothing was changed. The product may have been changed or deleted: refresh the page to check.')
  throw new SaveError('The stock couldn’t be changed. Please try again.')
}

/** Removes a product for good. The database refuses if it is in an order. */
export async function deleteProduct({ id, image_path, more_photos }: Product) {
  const { error } = await shop().from('products').delete().eq('id', id).select('id').abortSignal(AbortSignal.timeout(15000)).single()
  if (error) {
    console.warn('Product was not deleted:', error)
    if (!error.code) throw new SaveError('We lost the connection while deleting. Refresh the page to see whether it’s gone.')
    if (error.code === '23503') throw new SaveError('This product is in a customer’s order, so it can’t be deleted. Hide it from the shop instead.')
    if (error.code === '42501') throw new SaveError('This account isn’t allowed to delete products.')
    if (error.code === 'PGRST116') throw new SaveError('Nothing was deleted. It may already be gone: refresh the page to check.')
    throw new SaveError('The product couldn’t be deleted. Please try again.')
  }
  /* If this fails, the leftover photos only take up a little space */
  const files = [image_path, ...more_photos].filter((path) => !path.startsWith('/'))
  if (files.length > 0) await shop().storage.from('product-images').remove(files)
}
