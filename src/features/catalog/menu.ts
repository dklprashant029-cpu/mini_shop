import { isDeal } from './details'
import { useProducts } from './products'
import { categories, devices } from './shop-data'

/** What the menus show: only categories, devices and brands that lead to a product. */
export function useMenu() {
  const { products } = useProducts()
  const brandsOf = (list: typeof products) => [...new Set(list.map((p) => p.brand).filter(Boolean))].sort().slice(0, 12)
  const devicesOf = (list: typeof products) => devices.filter((d) => list.some((p) => p.works_with.includes(d.id)))
  const kinds = categories.map((c) => {
    const all = products.filter((p) => p.category === c.id)
    const ready = all.filter((p) => p.stock > 0)
    return {
      ...c,
      all,
      devices: devicesOf(all),
      brands: brandsOf(all),
      deals: ready.filter(isDeal).length,
      /* The newest that can be bought, price drops first */
      shown: [...ready].sort((a, b) => Number(isDeal(b)) - Number(isDeal(a)) || b.created_at.localeCompare(a.created_at)).slice(0, 3),
    }
  }).filter((c) => c.all.length > 0)
  return { kinds, devices: devicesOf(products), brands: brandsOf(products) }
}
