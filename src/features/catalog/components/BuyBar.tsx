import { useEffect, useState, type RefObject } from 'react'
import { thumb } from '../details'
import type { Product } from '../types'
import { AddButton } from './AddButton'
import { Price } from './Price'

/** Keeps the price and the button at hand once the real ones (`after`) have scrolled away. Steps aside for the footer. */
export function BuyBar({ product, after, onAdd }: { product: Product; after: RefObject<HTMLElement | null>; onAdd: () => void }) {
  const [past, setPast] = useState(false)
  const [end, setEnd] = useState(false)
  useEffect(() => {
    const foot = document.querySelector('footer')
    /* Everything below the screen counts as seen, so jumping straight past the buttons is noticed too */
    const buttons = new IntersectionObserver((seen) => setPast(!seen.at(-1)!.isIntersecting), { rootMargin: '0px 0px 100000px 0px' })
    /* Only once the footer fills half the screen: on a short page a little of it always shows */
    const footer = new IntersectionObserver((seen) => setEnd(seen.at(-1)!.isIntersecting), { rootMargin: '0px 0px -50% 0px' })
    if (after.current) buttons.observe(after.current)
    if (foot) footer.observe(foot)
    return () => { buttons.disconnect(); footer.disconnect() }
  }, [after])
  if (!past || end) return null
  return (
    <section aria-label="Buy this product" className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 animate-in border-t bg-card shadow-lift duration-300 fade-in slide-in-from-bottom-4 lg:bottom-0">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-4 py-2">
        <img src={thumb(product.image_path)} alt="" width={48} height={48} className="size-12 shrink-0 rounded-md bg-muted object-cover max-[22rem]:hidden" />
        <div className="min-w-0 grow">
          <p className="truncate text-sm font-semibold">{product.name}</p>
          <p className="text-sm"><Price product={product} /></p>
        </div>
        <AddButton className="shrink-0" aria-label={`Add to cart: ${product.name}`} onAdd={onAdd}>Add to cart</AddButton>
      </div>
    </section>
  )
}
