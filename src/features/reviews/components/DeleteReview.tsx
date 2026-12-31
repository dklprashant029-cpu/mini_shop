import { useState } from 'react'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { deleteReview, ReviewError, type Review } from '../reviews'

/** A delete button that asks first. onDeleted runs only once the review is really gone. */
export function DeleteReview({ review, mine = false, onDeleted }: { review: Pick<Review, 'id' | 'name'>; mine?: boolean; onDeleted: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const whose = mine ? 'your review' : `the review by ${review.name}`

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
      await deleteReview(review.id)
      onDeleted()
    } catch (error) {
      if (!(error instanceof ReviewError)) console.warn(error)
      setFailure(error instanceof ReviewError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive" aria-label={`Delete ${whose}`}>Delete</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle className="wrap-anywhere">Delete {whose}?</AlertDialogTitle>
        <AlertDialogDescription>This removes it from the shop for good.</AlertDialogDescription>
        {failure && <p role="alert" className="text-destructive">{failure}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel asChild><Button variant="outline" aria-disabled={busy}>Keep it</Button></AlertDialogCancel>
          <Button variant="outline" className="border-destructive text-destructive hover:text-destructive" aria-disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete for good'}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
