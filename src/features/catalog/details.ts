import type { Product } from './types'

/** "Power: 30 W" on each line becomes a name and a value. Lines without both are left out. */
export function specsOf({ specs }: Pick<Product, 'specs'>): [string, string][] {
  return specs.split('\n').flatMap((line) => {
    const at = line.indexOf(':')
    const name = line.slice(0, at).trim()
    const value = line.slice(at + 1).trim()
    return at > 0 && name && value ? [[name, value] as [string, string]] : []
  })
}

/** The value of one specification, whatever the capitals. Empty if the shop hasn't said. */
export const specOf = (p: Product, name: string) => specsOf(p).find(([n]) => n.toLowerCase() === name.toLowerCase())?.[1] ?? ''

/** How much less it costs than before, rounded down, or 0. */
export const percentOff = ({ was_paisa, price_paisa }: Product) => (was_paisa && was_paisa > price_paisa ? Math.floor((1 - price_paisa / was_paisa) * 100) : 0)
export const isDeal = (p: Product) => !!p.was_paisa && p.was_paisa > p.price_paisa

/** The choices of one product, such as its colours: the same shop and the same group. */
export const variantsOf = (product: Product, products: Product[]) =>
  (product.variant_group ? products.filter((p) => p.variant_group === product.variant_group && p.shop_id === product.shop_id) : [])
    .sort((a, b) => a.variant_name.localeCompare(b.variant_name, undefined, { numeric: true }))

/** The shop's own photos have a small copy (public/products/small) for phones and cards. */
export const smaller = (path: string) => {
  const name = /^\/products\/([^/]+\.jpg)$/.exec(path)?.[1]
  return name ? `/products/small/${name} 600w, ${path} 1000w` : undefined
}
/** The small copy where there is one, for photos no bigger than a stamp. */
export const thumb = (path: string) => path.replace(/^\/products\/(?:more\/)?([^/]+\.jpg)$/, '/products/small/$1')
/** The width of a card's photo: half the screen on phones, then a third or a quarter. */
export const cardSizes = '(min-width: 1024px) 300px, (min-width: 768px) 33vw, 50vw'
