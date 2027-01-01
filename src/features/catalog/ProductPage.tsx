import { Banknote, ChevronRight, CircleCheck, PackageOpen, ShieldCheck, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { NotFoundPage } from '@/NotFoundPage'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/cart'
import { QuantityStepper } from '@/features/cart/components/QuantityStepper'
import { onlinePayment } from '@/features/checkout/payment'
import { RatingLine } from '@/features/reviews/components/Stars'
import { fetchRatings } from '@/features/reviews/reviews'
import { ReviewsSection } from '@/features/reviews/ReviewsSection'
import { CompareButton } from '@/features/saved/CompareButton'
import { SaveButton } from '@/features/saved/SaveButton'
import { useSaved } from '@/features/saved/saved'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { AddButton } from './components/AddButton'
import { BuyBar } from './components/BuyBar'
import { Gallery } from './components/Gallery'
import { Price } from './components/Price'
import { ProductRow } from './components/ProductRow'
import { SoldBy } from './components/SoldBy'
import { StockBadge } from './components/StockBadge'
import { Together } from './components/Together'
import { specsOf, variantsOf } from './details'
import { shopUrl } from './filters'
import { alike, fits, pick, useProducts, WhenLoaded } from './products'
import { categories, devices, labelOf, returnPolicy } from './shop-data'
import type { Product } from './types'

export function ProductPage() {
  const { id } = useParams()
  const { products } = useProducts()
  const product = products.find((p) => p.id === id)
  return <WhenLoaded>{product ? <Details key={product.id} product={product} /> : <NotFoundPage />}</WhenLoaded>
}

/** The heading takes the focus too, so keyboard and screen reader users arrive there as well. */
function showReviews() {
  const heading = document.getElementById('reviews')
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}

/* Only what the checkout really does: it adds nothing to the price, and orders can be cancelled until they are sent */
const facts = [
  ...(onlinePayment ? [] : [{ icon: Banknote, text: 'Pay in cash when it arrives.' }]),
  { icon: CircleCheck, text: 'The price you see is the price you pay. Checkout adds nothing.' },
  ...(onlinePayment ? [] : [{ icon: Undo2, text: 'Changed your mind? Cancel free until the order is sent.' }]),
  ...(returnPolicy ? [{ icon: PackageOpen, text: returnPolicy }] : []),
]

function Details({ product }: { product: Product }) {
  const { add, lines, setQuantity } = useCart()
  const { products, savedAt } = useProducts()
  const { seen, look, compared } = useSaved()
  const { data: ratings } = useLoaded('ratings', fetchRatings)
  const [wanted, setWanted] = useState(1)
  const buttons = useRef<HTMLDivElement>(null)
  const go = useNavigate()
  const choices = variantsOf(product, products)
  useTitle(product.name, product.description)
  useEffect(() => look(product.id), [product.id])

  const inCart = lines.find((l) => l.product.id === product.id)?.quantity ?? 0
  const left = product.stock - inCart
  const full = left < 1
  const amount = Math.min(wanted, Math.max(left, 1))
  const rating = ratings?.[product.id]
  const similar = alike(product, products).slice(0, 4)
  const fitting = fits(product, products).filter((p) => !similar.includes(p)).slice(0, 4)
  const before = pick(products, seen).filter((p) => p.id !== product.id && !similar.includes(p) && !fitting.includes(p))

  const addSome = () => { add(product.id, amount); setWanted(1) }
  /* Pressing it again after coming back doesn't order more than the number shown here */
  const buyNow = () => { setQuantity(product.id, Math.max(inCart, Math.min(wanted, product.stock))); go('/checkout') }

  return (
    <>
      <nav aria-label="Where you are">
        <ol className="flex flex-wrap items-center gap-x-2 text-sm">
          <li><Link to="/shop" className="inline-flex min-h-11 min-w-11 items-center text-brand underline-offset-4 hover:underline">All products</Link></li>
          {product.category && labelOf(categories, product.category) && (
            <li className="flex items-center gap-2">
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              <Link to={shopUrl({ category: [product.category] })} className="inline-flex min-h-11 min-w-11 items-center text-brand underline-offset-4 hover:underline">{labelOf(categories, product.category)}</Link>
            </li>
          )}
        </ol>
      </nav>
      <div className="mt-2 grid gap-6 md:grid-cols-2 md:gap-8">
        <Gallery product={product} />
        <div className="flex min-w-0 flex-col items-start gap-4">
          <h1 className="text-2xl leading-tight wrap-anywhere lg:text-4xl">{product.name}</h1>
          {rating && <RatingLine {...rating} />}
          <p className="text-2xl"><Price product={product} /></p>
          <StockBadge stock={product.stock} />
          <SoldBy product={product} link />
          <p className="max-w-prose text-muted-foreground">{product.description}</p>
          {choices.length > 1 && (
            <nav aria-label="Choices" className="grid gap-2">
              <p className="font-semibold">{product.variant_group}: {product.variant_name}</p>
              <div className="flex flex-wrap gap-2">
                {choices.map((p) => <Button key={p.id} asChild variant="outline" className="aria-[current=page]:border-brand aria-[current=page]:bg-brand/10 aria-[current=page]:text-brand"><Link to={`/product/${p.id}`} replace aria-current={p.id === product.id ? 'page' : undefined}>{p.variant_name}{p.stock < 1 && <span className="text-sm font-normal text-muted-foreground">sold out</span>}</Link></Button>)}
              </div>
            </nav>
          )}
          {!full && <QuantityStepper value={amount} max={left} onChange={setWanted} />}
          <div ref={buttons} className="flex w-full flex-wrap gap-2">
            <AddButton className="w-full md:w-auto md:px-8" disabled={full} onAdd={addSome}>{product.stock < 1 ? 'Sold out' : 'Add to cart'}</AddButton>
            {product.stock > 0 && savedAt === null && <Button variant="outline" className="grow md:grow-0 md:px-8" onClick={buyNow}>Buy now</Button>}
            <SaveButton product={product} words className="grow md:grow-0" />
            <CompareButton product={product} words className="grow md:grow-0" />
          </div>
          {compared.length > 1 && <Link to="/compare" className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4">See {compared.length} products side by side</Link>}
          <p role="status" className="text-muted-foreground">
            {inCart > 0 && (full ? `All ${product.stock} we have are in your cart.` : `${inCart} in your cart.`)}
          </p>
          <ul className="grid w-full gap-2 rounded-lg border bg-muted p-4">
            {facts.map(({ icon: Icon, text }) => <li key={text} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />{text}</li>)}
            {product.warranty && <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">Warranty: {product.warranty}</span></li>}
          </ul>
          <Button variant="link" className="px-0" onClick={showReviews}>Read or write a review</Button>
        </div>
      </div>
      <Specs product={product} />
      <Together product={product} />
      <ProductRow title="You may also like" products={similar} ratings={ratings} />
      <ProductRow title="Accessories for the same devices" products={fitting} ratings={ratings} />
      <ReviewsSection key={product.id} product={product.id} />
      <ProductRow title="Recently viewed" products={before} ratings={ratings} />
      {!full && <BuyBar product={product} after={buttons} onAdd={addSome} />}
    </>
  )
}

/* A long list starts folded */
const few = 8

/** What the shop knows about the product. Empty details are left out. */
function Specs({ product }: { product: Product }) {
  const [all, setAll] = useState(false)
  const rows = [
    ['Brand', product.brand],
    ['Category', labelOf(categories, product.category)],
    ['Works with', product.works_with.map((d) => labelOf(devices, d)).filter(Boolean).join(', ')],
    ...specsOf(product),
    ['Warranty', product.warranty],
  ].filter(([, value]) => value)
  if (rows.length === 0) return null
  return (
    <section aria-labelledby="details" className="mt-8 border-t pt-6">
      <h2 id="details" className="text-2xl lg:text-3xl">Details</h2>
      <dl className="mt-4 max-w-2xl">
        {(all ? rows : rows.slice(0, few)).map(([name, value], i) => (
          <div key={i} className="grid grid-cols-[8rem_1fr] gap-4 border-b py-3 last:border-b-0">
            <dt className="text-muted-foreground wrap-anywhere">{name}</dt>
            <dd className="min-w-0 font-semibold wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      {rows.length > few && <Button variant="outline" aria-expanded={all} className="mt-2" onClick={() => setAll(!all)}>{all ? 'Show fewer details' : `Show all ${rows.length} details`}</Button>}
    </section>
  )
}
