import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { useProducts } from '../products'

/** The list takes the focus too, so keyboard users carry on from the first product. */
function showProducts() {
  const list = document.getElementById('products')
  list?.focus({ preventScroll: true })
  list?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

/** The introduction at the top of the shop. Its photos are only decoration; the products below describe them. */
export function Hero() {
  const { products, status } = useProducts()
  /* Three from different parts of the list, so they don't repeat the first cards */
  const photos = [0.25, 0.5, 0.8].map((at) => products[Math.floor(products.length * at)]?.image_path)
  const show = status === 'loading' || products.length > 2
  return (
    <section className="relative isolate grid justify-items-center gap-4 py-6 text-center md:gap-6 lg:pt-12">
      <div aria-hidden="true" className="absolute inset-0 -z-10 hidden bg-dots md:block" />
      <h1 className="text-4xl leading-tight md:text-5xl lg:text-6xl lg:leading-tight">
        Everyday tech,{' '}
        {show && <Photo src={photos[0]} className="mx-1 inline-block size-[1.1em] rounded-md align-[-0.25em] shadow-card" />}
        <br /><span className="text-glow">priced in rupees.</span>
      </h1>
      <p className="max-w-lg text-muted-foreground lg:text-lg">Phone and laptop accessories with clear prices, stock you can see and reviews from customers.</p>
      <div className="flex flex-wrap justify-center gap-4">
        <Button disabled={products.length === 0} onClick={showProducts}>Browse products</Button>
        <Button asChild variant="outline"><Link to="/orders">See your orders</Link></Button>
      </div>
      {show && (
        <div aria-hidden="true" className="mt-4 mb-6 hidden justify-center md:flex">
          {photos.map((src, i) => (
            <div key={i} className={`w-60 rounded-lg border bg-card p-2 shadow-lift lg:w-72 ${['translate-x-8 translate-y-4 -rotate-6', 'z-10', '-translate-x-8 translate-y-4 rotate-6'][i]}`}>
              <Photo src={src} className="aspect-4/3 w-full rounded-md" />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/** Keeps its space while the products load, so nothing jumps. */
function Photo({ src, className }: { src?: string; className: string }) {
  return src ? <img src={src} alt="" className={`object-cover ${className}`} /> : <span className={`block bg-muted ${className}`} />
}
