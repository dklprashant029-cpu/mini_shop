import { useState, type FormEvent } from 'react'
import { AskFirst } from '@/components/AskFirst'
import { LongField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import type { OrderItem } from '@/features/orders/orders'
import { formatNpr } from '@/lib/money'
import { answerReturn } from './sales'
import { ShopError } from './shops'

const says = { asked: 'The customer wants to return this', accepted: 'You accepted this return', refused: 'You refused this return', returned: 'Returned, and the money given back' }

/** A customer's request to return one item, and the shop's answer. */
export function AnswerReturn({ item, ours, onDone }: { item: OrderItem; ours: boolean; onDone: (message: string) => void }) {
  const [refusing, setRefusing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  if (!item.return_state) return null
  const name = item.product_name
  const cash = formatNpr(item.unit_price_paisa * item.quantity)

  const refuse = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const words = String(new FormData(e.currentTarget).get('words')).trim().replace(/\r\n/g, '\n')
    setProblem(words.length < 5 ? 'Write why, so the customer understands.' : '')
    if (words.length < 5) return
    setBusy(true)
    try {
      await answerReturn(item, ours, 'refused', words)
      onDone('Return refused')
    } catch (error) {
      setProblem(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="mt-2 grid gap-2 rounded-lg border bg-muted p-4">
      <p className={item.return_state === 'asked' || item.return_state === 'accepted' ? 'font-semibold text-warning' : 'font-semibold'}>{says[item.return_state]}</p>
      {item.return_reason && <p>{item.return_reason === 'damaged' ? 'Arrived damaged or doesn’t work' : 'Not what was ordered'}</p>}
      <p className="whitespace-pre-line wrap-anywhere">“{item.return_note}”</p>
      {item.return_answer && <p className="whitespace-pre-line wrap-anywhere">Your answer: “{item.return_answer}”</p>}
      {item.return_state === 'asked' && !refusing && (
        <div className="flex flex-wrap gap-2">
          <AskFirst button="Accept return" name={`Accept the return of ${name}`} title={`Accept the return of ${name}?`} yes="Yes, accept it"
            text={`You’ll collect the item and give the customer ${cash} back. Call them to agree on a time.`}
            act={() => answerReturn(item, ours, 'accepted')} onDone={() => onDone('Return accepted')} />
          <Button variant="outline" aria-label={`Refuse the return of ${name}`} onClick={() => setRefusing(true)}>Refuse</Button>
        </div>
      )}
      {item.return_state === 'asked' && refusing && (
        <form onSubmit={refuse} noValidate className="grid gap-4">
          <LongField label="Why not?" name="words" rows={3} maxLength={500} autoFocus error={problem} hint="The customer reads this. It can’t be changed afterwards." />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" aria-disabled={busy}>{busy ? 'Saving…' : 'Refuse return'}</Button>
            <Button type="button" variant="outline" disabled={busy} onClick={() => { setRefusing(false); setProblem('') }}>Back</Button>
          </div>
        </form>
      )}
      {item.return_state === 'accepted' && (
        <div>
          <AskFirst button="Item back, money returned" name={`${name} is back and the money returned`} title={`Is the return of ${name} finished?`} yes="Yes, it’s finished"
            text={`Only say yes once you have the item and the customer has the ${cash}. It then no longer counts as a sale. If it can be sold again, change the stock yourself.`}
            act={() => answerReturn(item, ours, 'returned')} onDone={() => onDone('Return finished')} />
        </div>
      )}
    </div>
  )
}
