import { useState } from 'react'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { ShopError } from '@/features/seller/shops'

/** A button that asks before doing something that can’t be undone, and stays open if it fails. `name` is for screen readers. */
export function AskFirst({ button, name, title, text, yes, no = 'Not yet', outline, act, onDone }: { button: string; name?: string; title: string; text: string; yes: string; no?: string; outline?: boolean; act: () => Promise<void>; onDone: () => void }) {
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
          <AlertDialogCancel asChild><Button variant="outline" aria-disabled={busy}>{no}</Button></AlertDialogCancel>
          <Button aria-disabled={busy} onClick={go}>{busy ? 'Saving…' : yes}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
