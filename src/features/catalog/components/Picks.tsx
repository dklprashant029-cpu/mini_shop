import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { formatNpr } from '@/lib/money'
import { smaller } from '../details'
import { shopUrl } from '../filters'
import { useProducts } from '../products'
import { categories } from '../shop-data'

const budget = 1500 /* rupees */

/** Two ways in that follow from today's prices and products, never from an invented sale. */
export function Picks() {
  const { products } = useProducts()
  const ready = products.filter((p) => p.stock > 0)
  const cheap = ready.filter((p) => p.price_paisa <= budget * 100)
  const biggest = categories.map((c) => ({ ...c, all: ready.filter((p) => p.category === c.id) })).sort((a, b) => b.all.length - a.all.length)[0]
  const picks = [
    { title: `Under ${formatNpr(budget * 100).replace(/\.00$/, '')}`, text: 'Useful things that cost little', all: cheap, to: shopUrl({ max: budget, stock: true }) },
    { title: biggest.label, text: 'Our widest choice', all: biggest.all, to: shopUrl({ category: [biggest.id] }) },
  ].filter((p) => p.all.length > 1)
  if (picks.length === 0) return null
  return (
    <div className="reveal mt-10 grid gap-4 md:grid-cols-2 lg:mt-14">
      {picks.map(({ title, text, all, to }) => (
        <Link key={title} to={to} className="dark group flex min-h-40 items-stretch overflow-hidden rounded-lg bg-navy text-foreground">
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-6">
            <span className="text-2xl leading-tight font-extrabold tracking-tight">{title}</span>
            <span className="text-muted-foreground">{text}</span>
            <span className="mt-2 inline-flex items-center gap-2 font-semibold text-brand">See {all.length} products<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
          </span>
          <img src={all[Math.floor(all.length / 2)].image_path} srcSet={smaller(all[Math.floor(all.length / 2)].image_path)} sizes="(min-width: 768px) 20vw, 40vw" alt="" width={200} height={200} loading="lazy" className="w-2/5 object-cover" />
        </Link>
      ))}
    </div>
  )
}
