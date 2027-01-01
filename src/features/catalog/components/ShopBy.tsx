import { Link } from 'react-router'
import { cardSizes, smaller } from '../details'
import { shopUrl } from '../filters'
import { useProducts } from '../products'
import { categories, devices } from '../shop-data'
import { Section } from './Section'

/** Quick ways into the Shop page from the home page. Only choices that lead to a product are shown. */
export function ShopBy() {
  const { products } = useProducts()
  const fits = devices.filter((d) => products.some((p) => p.works_with.includes(d.id)))
  /* The last product of each, so the photos differ from the introduction */
  const kinds = categories.map((c) => ({ ...c, all: products.filter((p) => p.category === c.id) })).filter((c) => c.all.length > 0)
  return (
    <>
      {kinds.length > 0 && (
        <Section title="Shop by category">
          <div className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
            {kinds.map(({ id, label, all }) => (
              <Link key={id} to={shopUrl({ category: [id] })} className="group overflow-hidden rounded-lg border bg-card shadow-card transition-shadow hover:shadow-lift">
                <span className="block overflow-hidden bg-muted"><img src={all[all.length - 1].image_path} srcSet={smaller(all[all.length - 1].image_path)} sizes={cardSizes} alt="" width={400} height={300} loading="lazy" className="aspect-4/3 w-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
                <span className="block p-3"><span className="block font-bold">{label}</span><span className="text-sm text-muted-foreground">{all.length} {all.length === 1 ? 'product' : 'products'}</span></span>
              </Link>
            ))}
          </div>
        </Section>
      )}
      {fits.length > 0 && (
        <Section title="Shop by device">
          <div className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4">
            {fits.map(({ id, label, icon: Icon }) => (
              <Link key={id} to={shopUrl({ device: [id] })} className="flex min-h-14 items-center gap-3 rounded-lg border bg-card p-3 font-semibold shadow-card transition-shadow hover:shadow-lift">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-brand/10 text-brand"><Icon className="size-5" /></span>
                <span className="min-w-0 leading-tight wrap-anywhere">{label}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </>
  )
}
