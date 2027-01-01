import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useProducts } from '@/features/catalog/products'
import type { Product } from '@/features/catalog/types'

export type CartLine = { product: Product; quantity: number }

type Cart = {
  lines: CartLine[]
  count: number
  add: (id: string, quantity?: number) => void
  setQuantity: (id: string, next: number) => void
  remove: (id: string) => void
  clear: () => void
  /** The drawer. `added` is the product just put in, which it points out */
  open: boolean
  added: string | null
  openCart: () => void
  closeCart: () => void
}

const CartContext = createContext<Cart | null>(null)

export function useCart() {
  const cart = use(CartContext)
  if (!cart) throw new Error('useCart must be used inside CartProvider')
  return cart
}

const KEY = 'shop-cart'

/** What this device kept, without anything that isn't a whole number of something. */
function readCart(): Record<string, number> {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return Object.fromEntries(Object.entries(kept ?? {}).filter(([, n]) => Number.isInteger(n) && n > 0))
  } catch {
    return {}
  }
}

/** Kept on this device, so a refresh doesn't empty it. Signing out does. Holds only product IDs and quantities; names, prices and stock always come from the catalogue. */
export function CartProvider({ children }: { children: ReactNode }) {
  const { products } = useProducts()
  const [quantities, setQuantities] = useState(readCart)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(quantities)) } catch { /* storage can be full or unavailable */ }
  }, [quantities])
  /* Another tab changed it: follow, so that an order placed there isn't placed again here */
  useEffect(() => {
    const follow = (e: StorageEvent) => { if (e.key === KEY || e.key === null) setQuantities(readCart()) }
    addEventListener('storage', follow)
    return () => removeEventListener('storage', follow)
  }, [])
  const [drawer, setDrawer] = useState<{ open: boolean; added: string | null }>({ open: false, added: null })
  const show = (added: string | null) => { toast.dismiss(); setDrawer({ open: true, added }) }
  const lines = Object.entries(quantities).flatMap(([id, quantity]) => {
    const product = products.find((p) => p.id === id)
    return product ? [{ product, quantity }] : []
  })

  const setQuantity = (id: string, next: number) => {
    const product = products.find((p) => p.id === id)
    if (!product || product.stock < 1 || !Number.isInteger(next)) return
    setQuantities((q) => ({ ...q, [id]: Math.min(Math.max(next, 1), product.stock) }))
  }
  const add = (id: string, quantity = 1) => {
    const product = products.find((p) => p.id === id)
    if (!product || product.stock < 1) return
    const had = quantities[id] ?? 0
    if (had >= product.stock) {
      toast(`All ${product.stock} we have are already in your cart`, { id })
      return
    }
    setQuantity(id, had + quantity)
    show(id)
  }
  const remove = (id: string) => setQuantities(({ [id]: _, ...rest }) => rest)
  const clear = () => setQuantities({})

  const count = lines.reduce((n, l) => n + l.quantity, 0)
  return <CartContext value={{ lines, count, add, setQuantity, remove, clear, ...drawer, openCart: () => show(null), closeCart: () => setDrawer((d) => ({ ...d, open: false })) }}>{children}</CartContext>
}
