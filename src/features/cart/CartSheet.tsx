import { CircleCheck } from 'lucide-react'
import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useProducts } from '@/features/catalog/products'
import { useCart } from './cart'
import { CartLines } from './components/CartLines'
import { CartSummary } from './components/CartSummary'

/** Slides in from the cart button, and by itself after something is added. */
export function CartSheet() {
  const { lines, count, open, added, closeCart } = useCart()
  const { savedAt } = useProducts()
  const title = useRef<HTMLHeadingElement>(null)
  const opener = useRef<Element | null>(null)
  const go = useNavigate()
  const fresh = lines.find((l) => l.product.id === added)?.product

  const leave = (to: string) => {
    opener.current = document.getElementById('main') /* closing the cart then moves focus to the new page */
    closeCart()
    go(to)
  }

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) closeCart() }}>
      <SheetContent
        className="w-full gap-0 bg-card sm:max-w-md"
        onOpenAutoFocus={() => { opener.current = document.activeElement }}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (opener.current instanceof HTMLElement) opener.current.focus() }}
      >
        <SheetHeader className="border-b pr-16">
          <SheetTitle ref={title} tabIndex={-1} className="text-2xl outline-none">Your cart</SheetTitle>
          <SheetDescription role="status">{count === 0 ? 'No items' : count === 1 ? '1 item' : `${count} items`}</SheetDescription>
          {fresh && <p className="flex animate-in items-start gap-2 text-sm font-semibold text-success duration-300 fade-in slide-in-from-top-1"><CircleCheck className="size-5 shrink-0 animate-in duration-500 zoom-in-50" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">{fresh.name} is in your cart</span></p>}
        </SheetHeader>
        {lines.length === 0 ? (
          <div className="grid justify-items-start gap-4 p-4">
            <p>Your cart is empty.</p>
            <SheetClose asChild><Button variant="outline">Keep browsing</Button></SheetClose>
          </div>
        ) : (
          <>
            <CartLines added={fresh?.id} onRemove={() => title.current?.focus()} className="grow overflow-y-auto px-4" />
            <SheetFooter className="gap-2 border-t pb-[max(1rem,env(safe-area-inset-bottom))]">
              <CartSummary items={lines} offline={savedAt !== null} onCheckout={() => leave('/checkout')} />
              <div className="grid grid-cols-2 gap-2">
                <SheetClose asChild><Button variant="outline" className="px-2">Continue shopping</Button></SheetClose>
                <Button variant="outline" onClick={() => leave('/cart')}>View cart</Button>
              </div>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
