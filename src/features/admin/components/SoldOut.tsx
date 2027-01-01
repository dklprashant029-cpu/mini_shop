import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { Product } from '@/features/catalog/types'
import { SaveError, saveStock } from '../admin'

/** `was` is the stock before it was marked sold out on this page, so a mis-tap can be undone. */
export function SoldOut({ product, base, was, onSaved }: { product: Product; base: string; was?: number; onSaved: (stock: number) => void }) {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const { id, name, stock } = product

  if (stock < 1 && !was) {
    return <Button asChild variant="outline" className="justify-self-start"><Link to={`${base}/product/${id}`} aria-label={`Add stock: ${name}`}>Add stock</Link></Button>
  }
  const save = async () => {
    if (busy) return
    const next = stock < 1 ? was! : 0
    setBusy(true)
    setProblem('')
    try {
      await saveStock(id, next)
      onSaved(next)
      toast(next ? `${name} is back in stock` : `${name} is marked as sold out`)
    } catch (error) {
      setProblem(error instanceof SaveError ? error.message : 'The stock couldn’t be changed. Please try again.')
    }
    setBusy(false)
  }
  return (
    <>
      <Button variant="outline" className="justify-self-start" aria-disabled={busy} aria-label={stock < 1 ? `Undo: put ${was} of ${name} back in stock` : `Mark as sold out: ${name}`} onClick={save}>
        {busy ? 'Saving…' : stock < 1 ? 'Undo' : 'Mark as sold out'}
      </Button>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
    </>
  )
}
