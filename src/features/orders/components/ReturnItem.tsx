import { useState, type FormEvent } from 'react'
import { LongField, SelectField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { call, ShopError } from '@/features/seller/shops'
import { reasons, returnBy, type OrderItem } from '../orders'

const says = {
  asked: 'You asked to return this. The shop will answer here.',
  accepted: 'The shop accepted your return. They’ll call you to collect it and give your money back.',
  refused: 'The shop didn’t accept your return.',
  returned: 'Returned, and your money is back.',
}

/** For the customer: asks for a return of one delivered item, or shows how it is going. */
export function ReturnItem({ item, onDone }: { item: OrderItem; onDone: () => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [missing, setMissing] = useState('')
  const [failure, setFailure] = useState('')
  if (item.return_state) {
    return (
      <div className="grid gap-1">
        <p className={item.return_state === 'refused' ? 'text-destructive' : item.return_state === 'asked' ? 'text-warning' : 'text-success'}>{says[item.return_state]}</p>
        {item.return_answer && <p className="whitespace-pre-line wrap-anywhere">“{item.return_answer}”</p>}
      </div>
    )
  }
  const last = returnBy(item)
  if (!last) return null
  const day = last.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kathmandu' })

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = new FormData(form)
    const words = String(data.get('words')).trim().replace(/\r\n/g, '\n')
    setFailure('')
    setMissing(words.length < 5 ? 'Write a few words about what is wrong.' : '')
    if (words.length < 5) { (form.elements.namedItem('words') as HTMLElement).focus(); return }
    setBusy(true)
    try {
      await call('ask_return', { item: item.id, reason: data.get('reason'), words }, 'Your request couldn’t be sent. Please try again.')
      onDone()
    } catch (error) {
      setFailure(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <Button variant="outline" aria-label={`Ask to return ${item.product_name}`} onClick={() => setOpen(true)}>Ask for a return</Button>
        <p className="text-sm text-muted-foreground">Until {day}</p>
      </div>
    )
  }
  return (
    <form onSubmit={send} noValidate aria-label={`Return ${item.product_name}`} className="mt-2 grid gap-4 rounded-lg border bg-muted p-4">
      <SelectField label="What’s wrong?" name="reason" autoFocus>
        {Object.entries(reasons).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </SelectField>
      <LongField label="Tell the shop more" name="words" rows={3} maxLength={500} error={missing} hint={item.quantity > 1 ? 'Say how many of them it’s about. You can ask once.' : 'You can ask once.'} />
      {failure && <p role="alert" className="text-destructive">{failure}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" aria-disabled={busy}>{busy ? 'Sending…' : 'Send request'}</Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Keep the item</Button>
      </div>
    </form>
  )
}
