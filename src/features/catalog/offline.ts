import type { Product, Seller } from './types'

/*
 * What this device keeps for browsing without internet: the public catalogue and its photos.
 * Never put anything here that belongs to one customer.
 */

const KEY = 'shop-catalogue-1' /* raise the number if Product changes */

export function saveCatalogue(products: Product[], shops: Seller[]) {
  try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), products, shops })) } catch { /* storage can be full or unavailable */ }
}

export function readSaved(): { at: number; products: Product[]; shops?: Seller[] } | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return typeof saved?.at === 'number' && Array.isArray(saved.products) ? saved : null
  } catch {
    return null
  }
}

/** Saves uploaded photos where the service worker looks for them (vite.config.ts), and drops ones no longer sold. */
export async function keepPhotos(products: Product[]) {
  if (!import.meta.env.PROD || !('caches' in window)) return
  try {
    const photos = await caches.open('product-photos')
    const wanted = products.map((p) => p.image_path).filter((path) => /^https?:/.test(path))
    /* The extra photos are only kept once somebody has looked at them */
    const used = [...wanted, ...products.flatMap((p) => p.more_photos ?? [])]
    for (const old of await photos.keys()) if (!used.includes(old.url)) await photos.delete(old)
    for (const url of wanted) {
      if (!await photos.match(url, { ignoreVary: true })) await photos.add(new Request(url, { mode: 'cors', credentials: 'omit' })).catch(() => {})
    }
  } catch (problem) {
    console.warn('Photos were not saved for offline use:', problem)
  }
}
