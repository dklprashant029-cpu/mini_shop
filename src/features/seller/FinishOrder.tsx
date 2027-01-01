import { useState } from 'react'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { orderNumber } from '@/features/orders/orders'
import { formatNpr } from '@/lib/money'
import { finishOrder, type SoldOrder } from './sales'
import { ShopError } from './shops'

/** The two ways a cash order ends. Neither can be undone, so both ask first. */
export function FinishOrder({ order, ours, onDone }: { order: SoldOrder; ours: boolean; onDone: (message: string) => void }) {
  const number = orderNumber(order)
  const cash = formatNpr(order.items.reduce((sum, i) => sum + i.unit_price_paisa * i.quantity, 0))
  return (
    <div className="flex flex-wrap gap-2">
      <Ask button="Delivered, cash received" name={`Order ${number} is delivered and the cash received`} title={`Did you deliver order ${number}?`} yes="Yes, I have the cash"
        text={`Only say yes once the customer has the items and you have ${cash} in cash.`}
        act={() => finishOrder(order, ours, 'delivered')} onDone={() => onDone(`Order ${number} delivered`)} />
      <Ask outline button="Cancel" name={`Cancel order ${number}`} title={`Cancel order ${number}?`} yes="Cancel this order"
        text="Your items go back in stock, and the customer sees that they were cancelled. Call the customer first, so they know why."
        act={() => finishOrder(order, ours, 'cancelled')} onDone={() => onDone(`Order ${number} cancelled`)} />
    </div>
  )
}

function Ask({ button, name, title, text, yes, outline, act, onDone }: { button: string; name: string; title: string; text: string; yes: string; outline?: boolean; act: () => Promise<void>; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const change = (next: boolean) => { if (!busy) { setFailure(''); setOpen(next) } }
  const go = async () => {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await act()
      setOpen(false)
      onDone()
    } catch (error) {
      if (!(error instanceof ShopError)) console.warn(error)
      setFailure(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }
  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogTrigger asChild><Button variant={outline ? 'outline' : 'default'} aria-label={name}>{button}</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{text}</AlertDialogDescription>
        {failure && <p role="alert" className="text-destructive">{failure}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel asChild><Button variant="outline" aria-disabled={busy}>Not yet</Button></AlertDialogCancel>
          <Button aria-disabled={busy} onClick={go}>{busy ? 'Saving…' : yes}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
