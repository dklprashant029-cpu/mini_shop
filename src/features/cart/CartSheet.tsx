import { useRef } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { PriceTag } from '@/features/catalog/components/PriceTag'
import { useProducts } from '@/features/catalog/products'
import { useCart } from './cart'
import { CartSummary } from './components/CartSummary'
import { QuantityStepper } from './components/QuantityStepper'

export function CartSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { lines, count, setQuantity, remove } = useCart()
  const { savedAt } = useProducts()
  const title = useRef<HTMLHeadingElement>(null)
  const opener = useRef<Element | null>(null)
  const go = useNavigate()

  const checkOut = () => {
    opener.current = document.getElementById('main') /* closing the cart then moves focus to the review page */
    onOpenChange(false)
    go('/checkout')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-full gap-0 bg-card sm:max-w-md"
        onOpenAutoFocus={() => { opener.current = document.activeElement }}
        onCloseAutoFocus={(e) => { e.preventDefault(); if (opener.current instanceof HTMLElement) opener.current.focus() }}
      >
        <SheetHeader className="border-b pr-16">
          <SheetTitle ref={title} tabIndex={-1} className="text-3xl font-normal outline-none">Your cart</SheetTitle>
          <SheetDescription role="status">{count === 0 ? 'No items' : count === 1 ? '1 item' : `${count} items`}</SheetDescription>
        </SheetHeader>
        {lines.length === 0 ? (
          <div className="grid justify-items-start gap-4 p-4">
            <p>Your cart is empty.</p>
            <SheetClose asChild><Button variant="outline">Keep browsing</Button></SheetClose>
          </div>
        ) : (
          <>
            <ul className="grow overflow-y-auto px-4">
              {lines.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-4 border-b py-4 last:border-b-0">
                  <img src={product.image_path} alt="" width={80} height={80} className="size-20 rounded-md border object-cover" />
                  <div className="grid grow gap-2">
                    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                      <h3 className="font-bold wrap-anywhere">{product.name}</h3>
                      <PriceTag paisa={product.price_paisa * quantity} />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <QuantityStepper value={quantity} max={product.stock} onChange={(next) => setQuantity(product.id, next)} />
                      <Button variant="ghost" aria-label={`Remove ${product.name}`} onClick={() => { remove(product.id); title.current?.focus() }}>Remove</Button>
                    </div>
                    {quantity >= product.stock && <p className="text-sm text-muted-foreground">That’s all we have in stock.</p>}
                  </div>
                </li>
              ))}
            </ul>
            <SheetFooter className="border-t pb-[max(1rem,env(safe-area-inset-bottom))]"><CartSummary items={lines} offline={savedAt !== null} onCheckout={checkOut} /></SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
