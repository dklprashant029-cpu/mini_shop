import { Link } from 'react-router'
import { useProducts } from '../products'
import { shopName } from '../shop-data'
import type { Product } from '../types'

/** Says whose product it is. `link` leads to the seller's page; cards leave it out, because the whole card is already a link. */
export function SoldBy({ product, link }: { product: Product; link?: boolean }) {
  const { shops } = useProducts()
  const seller = shops.find((s) => s.id === product.shop_id)
  return (
    <p className="text-sm text-muted-foreground wrap-anywhere">
      Sold by {seller && link
        ? <Link to={`/shops/${seller.id}`} className="inline-flex min-h-11 min-w-11 items-center font-semibold text-brand underline underline-offset-4">{seller.name}</Link>
        : product.shop_id ? seller?.name ?? 'another shop' : shopName}
    </p>
  )
}
