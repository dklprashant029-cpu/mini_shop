import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { shopUrl } from '../filters'
import { useProducts } from '../products'
import { categories, devices } from '../shop-data'

/** Quick ways into the Shop page from the home page. Only choices that lead to a product are shown. */
export function ShopBy() {
  const { products } = useProducts()
  const fits = devices.filter((d) => products.some((p) => p.works_with.includes(d.id)))
  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  return (
    <section aria-label="Find a product" className="mt-6 grid gap-6">
      {fits.length > 0 && <Row title="Shop by device" options={fits.map((d) => ({ ...d, to: shopUrl({ device: [d.id] }) }))} />}
      {kinds.length > 0 && <Row title="Shop by category" options={kinds.map((c) => ({ ...c, to: shopUrl({ category: [c.id] }) }))} />}
      <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 justify-self-start font-semibold text-brand underline-offset-4 hover:underline">
        Search and filter everything<ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  )
}

function Row({ title, options }: { title: string; options: { id: string; label: string; icon: typeof ArrowRight; to: string }[] }) {
  return (
    <div className="grid gap-2">
      <h2 className="text-2xl">{title}</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-4">
        {options.map(({ id, label, icon: Icon, to }) => (
          <Link key={id} to={to} className="flex min-h-14 items-center gap-3 rounded-lg border bg-card p-3 font-semibold shadow-card transition-shadow hover:shadow-lift">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-brand/10 text-brand"><Icon className="size-5" /></span>
            <span className="min-w-0 leading-tight wrap-anywhere">{label}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
