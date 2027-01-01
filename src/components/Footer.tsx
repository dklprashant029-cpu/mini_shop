import { Link } from 'react-router'
import { categories, returnPolicy, shopName } from '@/features/catalog/shop-data'
import { shopUrl } from '@/features/catalog/filters'
import { Newsletter } from '@/features/newsletter/Newsletter'
import { useProducts } from '@/features/catalog/products'

export function Footer() {
  const { products } = useProducts()
  const kinds = categories.filter((c) => products.some((p) => p.category === c.id))
  const groups = [
    { title: 'Shop', links: [['/shop', 'All products'], ...kinds.map((c) => [shopUrl({ category: [c.id] }), c.label])] },
    { title: 'You', links: [['/orders', 'Your orders'], ['/saved', 'Saved products'], ['/compare', 'Compare products'], ['/account', 'Your account']] },
    { title: 'Help', links: [['/help', 'Delivery and returns'], ['/sell', 'Open your shop']] },
  ]
  return (
    <footer className="dark mt-12 bg-navy text-foreground">
      <div className="mx-auto w-full max-w-7xl px-4"><Newsletter /></div>
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="grid content-start gap-3">
          <p className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><img src="/favicon.svg" alt="" width={28} height={28} className="size-7" />{shopName}</p>
          <p className="max-w-sm text-muted-foreground">Phone and laptop accessories, priced in Nepali rupees.</p>
          <p className="max-w-sm text-sm text-muted-foreground">{returnPolicy}</p>
        </div>
        {groups.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <p className="font-bold">{title}</p>
            <ul className="mt-1">{links.map(([to, label]) => <li key={to}><Link to={to} className="inline-flex min-h-11 min-w-11 items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
    </footer>
  )
}
