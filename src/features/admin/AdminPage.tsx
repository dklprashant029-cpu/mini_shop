import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { photoUrl, useProducts } from '@/features/catalog/products'
import type { Product } from '@/features/catalog/types'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { fetchShops } from '@/features/seller/shops'
import { adminArea, fetchAll, Waiting, type Area } from './admin'
import { DeleteProduct } from './components/DeleteProduct'
import { SoldOut } from './components/SoldOut'

/** The list of products to manage. Sellers get the same page, with only their own. */
export function AdminPage({ area = adminArea }: { area?: Area }) {
  const { base, title, shop } = area
  const { data, failed, retry } = useLoaded(shop ?? 'all', () => fetchAll(shop))
  const { data: shops } = useLoaded(shop ?? 'shops', async () => (shop ? [] : fetchShops()))
  const { reload } = useProducts()
  const heading = useRef<HTMLHeadingElement>(null)
  const [gone, setGone] = useState<string[]>([])
  /* Stock changed here since the list loaded, and what it was before */
  const [changed, setChanged] = useState<Record<string, { stock: number; was: number }>>({})
  const soldBy = (id: string) => {
    const seller = shops?.find((s) => s.id === id)
    return `Sold by ${seller?.name ?? 'another shop'}${seller?.status === 'suspended' ? ', which is suspended, so customers can’t see this' : ''}`
  }
  const products = data?.filter((p) => !gone.includes(p.id)).map((p) => ({ ...p, stock: changed[p.id]?.stock ?? p.stock }))
  useTitle(title)

  /* The deleted product's button has gone, so keyboard users continue from the top. The dialog holds focus until it closes */
  useEffect(() => { if (gone.length) heading.current?.focus() }, [gone])

  const deleted = ({ id, name }: Product) => {
    setGone((ids) => [...ids, id])
    reload()
    toast(`${name} deleted`)
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="outline-none text-2xl leading-tight lg:text-4xl">{title}</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild><Link to={`${base}/new`}>Add a product</Link></Button>
          {shop ? <Button asChild variant="outline"><Link to="/sell">Your shop</Link></Button> : (
            <>
              <Button asChild variant="outline"><Link to="/admin/shops">Manage shops</Link></Button>
              <Button asChild variant="outline"><Link to="/admin/dashboard">Dashboard</Link></Button>
            </>
          )}
        </div>
      </div>
      <div className="mt-6">
        {!products ? <Waiting what="the products" failed={failed} retry={retry} />
          : products.length === 0 ? <p>There are no products yet. Use “Add a product” to make your first one.</p>
          : (
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {products.map((p) => (
                <li key={p.id}>
                  <Card className="h-full flex-row items-start gap-3 p-4 md:gap-4">
                    <img src={photoUrl(p.image_path)} alt="" width={80} height={60} className="aspect-4/3 w-16 shrink-0 md:w-20 rounded-md border object-cover" />
                    <div className="grid min-w-0 grow gap-1">
                      <h2 className="font-sans font-bold wrap-anywhere">{p.name}</h2>
                      <p className="text-sm md:text-base"><PriceTag paisa={p.price_paisa} /></p>
                      <p className={p.stock < 1 ? 'text-destructive' : undefined}>{p.stock < 1 ? 'Sold out' : `${p.stock} in stock`}</p>
                      {!shop && p.shop_id && <p className="text-sm text-muted-foreground wrap-anywhere">{soldBy(p.shop_id)}</p>}
                      {!p.active && <Badge variant="secondary">Hidden from the shop</Badge>}
                      <SoldOut product={p} base={base} was={changed[p.id]?.was} onSaved={(stock) => { setChanged((all) => ({ ...all, [p.id]: { stock, was: p.stock } })); reload() }} />
                    </div>
                    <div className="grid shrink-0 justify-items-end gap-2">
                      <Button asChild variant="outline"><Link to={`${base}/product/${p.id}`} aria-label={`Edit ${p.name}`}>Edit</Link></Button>
                      <DeleteProduct product={p} onDeleted={() => deleted(p)} />
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
      </div>
    </>
  )
}
