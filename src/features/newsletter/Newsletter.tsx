import { useState, type FormEvent } from 'react'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { joinNewsletter } from './readers'

/** In the footer of every page. */
export function Newsletter() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [joined, setJoined] = useState(false)
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const mail = String(new FormData(e.currentTarget).get('newsletter')).trim()
    if (!/^[a-z0-9][^\s@,;"<>]*@[^\s@,;"<>]+\.[^\s@,;"<>]+$/i.test(mail)) return setProblem('Write an email address, for example name@example.com.')
    setBusy(true)
    setProblem('')
    const wrong = await joinNewsletter(mail).catch(() => 'That didn’t work. Please try again.')
    setBusy(false)
    if (wrong) setProblem(wrong)
    else setJoined(true)
  }
  return (
    <section aria-labelledby="newsletter" className="grid gap-4 border-b py-8 md:grid-cols-2 md:items-start md:gap-8">
      <div>
        <h2 id="newsletter" className="text-2xl">New products and price drops</h2>
        <p className="mt-1 text-muted-foreground">Leave your email to hear about them. We use it for nothing else, and you can ask us to remove it.</p>
      </div>
      {joined ? <p role="status" className="font-semibold">Thank you. Your address is on the list.</p> : (
        <form onSubmit={submit} noValidate className="flex flex-wrap items-end gap-2">
          <div className="min-w-0 grow basis-56"><Field label="Where to send news" name="newsletter" type="email" autoComplete="email" maxLength={200} error={problem || undefined} /></div>
          <Button type="submit" aria-disabled={busy} className={problem ? 'self-center' : ''}>{busy ? 'Adding…' : 'Keep me posted'}</Button>
        </form>
      )}
    </section>
  )
}
