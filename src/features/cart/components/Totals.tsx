import { PriceTag } from '@/features/catalog/components/PriceTag'
import { isDeal } from '@/features/catalog/details'
import type { CartLine } from '../cart'

/** How the total is made up. Delivery is free because checkout adds nothing (`facts` in ProductPage.tsx): change both together. */
export function Totals({ items, label }: { items: CartLine[]; label: string }) {
  const sum = (price: (l: CartLine) => number) => items.reduce((n, l) => n + price(l) * l.quantity, 0)
  const total = sum((l) => l.product.price_paisa)
  const before = sum((l) => (isDeal(l.product) ? l.product.was_paisa! : l.product.price_paisa))
  const row = 'flex flex-wrap items-baseline justify-between gap-x-4'
  return (
    <dl className="grid gap-1">
      <div className={row}><dt className="text-muted-foreground">Subtotal</dt><dd><PriceTag paisa={before} /></dd></div>
      {before > total && <div className={`${row} text-success`}><dt>Price drops</dt><dd>−<PriceTag paisa={before - total} /></dd></div>}
      <div className={row}><dt className="text-muted-foreground">Delivery</dt><dd className="font-bold">Free</dd></div>
      <div className={`${row} pt-1 text-xl`}><dt>{label}</dt><dd><PriceTag paisa={total} /></dd></div>
    </dl>
  )
}
