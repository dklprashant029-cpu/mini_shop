import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { Product } from '@/features/catalog/types'
import { deleteProduct, SaveError } from '../admin'

/** A delete button that asks first. onDeleted runs only once the product is really gone. */
export function DeleteProduct({ product, onDeleted }: { product: Product; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')

  const change = (next: boolean) => {
    if (busy) return
    setFailure('')
    setOpen(next)
  }
  const remove = async () => {
    if (busy) return
    setBusy(true)
    setFailure('')
    try {
      await deleteProduct(product)
      onDeleted()
    } catch (error) {
      if (!(error instanceof SaveError)) console.warn(error)
      setFailure(error instanceof SaveError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="icon" className="text-destructive hover:text-destructive" aria-label={`Delete ${product.name}`} title="Delete"><Trash2 aria-hidden="true" /></Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Delete {product.name}?</AlertDialogTitle>
        <AlertDialogDescription>
          This removes the product and its uploaded photo for good. To take it out of the shop for a while, edit it and untick “Show in the shop” instead.
        </AlertDialogDescription>
        {failure && <p role="alert" className="text-destructive">{failure}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel asChild><Button variant="outline" aria-disabled={busy}>Keep it</Button></AlertDialogCancel>
          <Button variant="outline" className="border-destructive text-destructive hover:text-destructive" aria-disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete for good'}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
