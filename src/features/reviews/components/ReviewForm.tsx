import { Star } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Field, LongField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { ReviewError, saveReview, type Review } from '../reviews'

const words = ['', 'Poor', 'Not great', 'OK', 'Good', 'Great']

/** Writes a review, or changes the one the customer wrote before. */
export function ReviewForm({ product, was, onSaved, onCancel }: { product: string; was?: Review; onSaved: () => void; onCancel?: () => void }) {
  const [rating, setRating] = useState(was?.rating ?? 0)
  const [name, setName] = useState(was?.name ?? '')
  const [comment, setComment] = useState(was?.comment ?? '')
  const [errors, setErrors] = useState<{ rating?: string; name?: string }>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const id = useId()

  const save = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    const found = {
      rating: rating ? undefined : 'Choose from 1 to 5 stars.',
      name: !name.trim() ? 'Enter a name to show with your review.' : name.includes('@') ? 'Everyone can see this name, so please don’t use an email address.' : undefined,
    }
    setErrors(found)
    setFailure('')
    if (found.rating || found.name) {
      form.current?.querySelector<HTMLElement>(found.rating ? 'input[type=radio]' : 'input[type=text]')?.focus()
      return
    }
    setBusy(true)
    try {
      await saveReview(product, { name: name.trim(), rating, comment: comment.trim() })
      onSaved()
    } catch (error) {
      if (!(error instanceof ReviewError)) console.warn(error)
      setFailure(error instanceof ReviewError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <form ref={form} noValidate onSubmit={save} className="grid max-w-lg gap-4">
      <fieldset aria-describedby={errors.rating ? `${id}-error` : undefined}>
        <legend className="font-medium">Your rating</legend>
        <div className="flex flex-wrap items-center">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="relative grid size-11 cursor-pointer place-items-center rounded-md text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary">
              <input type="radio" name={`${id}-rating`} value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}, ${words[n]}`} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              <Star className={`size-7 ${n <= rating ? 'fill-current' : ''}`} aria-hidden="true" />
            </label>
          ))}
          <span className="ml-2" aria-hidden="true">{words[rating]}</span>
        </div>
        {errors.rating && <p id={`${id}-error`} className="mt-2 text-destructive">{errors.rating}</p>}
      </fieldset>
      <Field label="Name to show" type="text" autoComplete="nickname" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} error={errors.name} hint="Everyone can see this. A first name is enough." />
      <LongField label="Your review (optional)" rows={4} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} hint="What did you like, and what could be better?" />
      {failure && <p role="alert" className="text-destructive">{failure}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" aria-disabled={busy}>{busy ? 'Saving…' : was ? 'Save changes' : 'Post review'}</Button>
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  )
}
