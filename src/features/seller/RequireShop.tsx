import { Link, Outlet, useOutletContext } from 'react-router'
import { Button } from '@/components/ui/button'
import { Waiting, type Area } from '@/features/admin/admin'
import { AdminPage } from '@/features/admin/AdminPage'
import { ProductFormPage } from '@/features/admin/ProductFormPage'
import { useAuth } from '@/features/auth/auth'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { fetchMyShop } from './shops'

/** Shows a seller's pages only to people whose shop is approved. The database checks it again (supabase/009-seller-products.sql). */
export function RequireShop() {
  const { user } = useAuth()
  const id = user?.id ?? ''
  const { data: shop, loading, failed, retry } = useLoaded(id, () => fetchMyShop(id))
  if (loading || failed) return <Waiting what="your shop" failed={failed} retry={retry} />
  if (shop?.status !== 'approved') return <NotOpen />
  return <Outlet context={{ base: '/sell', list: '/sell/products', title: 'My products', shop: shop.id } satisfies Area} />
}

function NotOpen() {
  useTitle('Your shop isn’t open')
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">Your shop isn’t open</h1>
      <p>You can add products once your shop is approved.</p>
      <Button asChild><Link to="/sell">See your shop</Link></Button>
    </div>
  )
}

/* The admin's screens, showing only this shop's products */
export const SellerProducts = () => <AdminPage area={useOutletContext<Area>()} />
export const SellerProductForm = () => <ProductFormPage area={useOutletContext<Area>()} />
