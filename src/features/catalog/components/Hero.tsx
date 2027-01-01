import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { smaller } from '../details'
import { shopUrl } from '../filters'
import { useProducts } from '../products'
import { categories } from '../shop-data'
import { PriceTag } from './PriceTag'

/** The introduction at the top of the shop, with one product in stock from each of three categories. */
export function Hero() {
  const { products, status } = useProducts()
  const kinds = categories.filter((c) => products.some((p) => p.category === c.id && p.stock > 0))
  const shown = kinds.slice(0, 3).map((c) => products.find((p) => p.category === c.id && p.stock > 0)!)
  const show = status === 'loading' || shown.length === 3
  return (
    <section className="dark grid items-center gap-8 overflow-hidden rounded-lg bg-navy p-6 text-foreground md:p-10 lg:min-h-[30rem] lg:grid-cols-[5fr_6fr] lg:py-6 lg:pr-6 lg:pl-12">
      <div className="grid animate-in gap-4 duration-500 fade-in slide-in-from-bottom-4">
        <h1 className="text-4xl leading-[1.05] md:text-6xl md:leading-[1.02]">Everyday tech, <span className="block text-brand">priced in rupees.</span></h1>
        <p className="max-w-md text-muted-foreground lg:text-lg">Phone and laptop accessories with clear prices and stock you can see. Pay when it arrives.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button asChild className="md:px-6"><Link to="/shop">Shop all products<ArrowRight aria-hidden="true" /></Link></Button>
          {kinds[0] && <Button asChild variant="outline" className="md:px-6"><Link to={shopUrl({ category: [kinds[0].id] })}>Shop {kinds[0].label.toLowerCase()}</Link></Button>}
        </div>
      </div>
      {show && (
        <div className="grid grid-cols-3 gap-2 lg:h-full lg:grid-cols-[3fr_2fr] lg:grid-rows-2">
          {[0, 1, 2].map((i) => <Shown key={i} product={shown[i]} first={i === 0} />)}
        </div>
      )}
    </section>
  )
}

/** Keeps its space while the products load, so nothing jumps. */
function Shown({ product, first }: { product?: ReturnType<typeof useProducts>['products'][number]; first: boolean }) {
  const size = first ? 'lg:row-span-2' : ''
  if (!product) return <span className={`block aspect-square rounded-lg bg-muted lg:aspect-auto lg:min-h-40 ${size}`} />
  return (
    <Link to={`/product/${product.id}`} className={`group relative block aspect-square overflow-hidden rounded-lg bg-muted lg:aspect-auto lg:min-h-40 ${size}`}>
      <img src={product.image_path} srcSet={smaller(product.image_path)} sizes="(min-width: 1024px) 300px, 33vw" fetchPriority="high" alt="" width={400} height={400} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <span className="absolute inset-x-2 bottom-2 hidden rounded-md bg-card px-3 py-2 text-sm md:block"><span className="block font-semibold">{product.name}</span><PriceTag paisa={product.price_paisa} /></span>
      <span className="sr-only md:hidden">{product.name}</span>
    </Link>
  )
}
