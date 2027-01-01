import { useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { isSample } from '@/features/catalog/shop-data'
import { supabase } from '@/lib/supabase'
import { useTitle } from '@/lib/use-title'
import { confirmUrl, explain } from './auth'

/** Sends a link for choosing a new password. The link opens ResetPage. */
export function ForgotPage() {
  const { state } = useLocation()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [sentTo, setSentTo] = useState('')
  useTitle('Forgot your password?')
  const back = <p><Link to="/login" state={state} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">Back to sign in</Link></p>

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const email = String(new FormData(e.currentTarget).get('email')).trim()
    setBusy(true)
    setProblem('')
    const error = supabase ? (await supabase.auth.resetPasswordForEmail(email, { redirectTo: confirmUrl() })).error : {}
    /* This refusal only comes for an address that has an account, so showing it would give that away */
    if (error && !('code' in error && error.code === 'email_address_not_authorized')) setProblem(explain(error))
    else setSentTo(email)
    setBusy(false)
  }

  /* The same words whether or not the address has an account */
  if (sentTo) return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-4">
      <h1 ref={(el) => el?.focus()} tabIndex={-1} className="text-3xl leading-tight outline-none lg:text-5xl">Check your email</h1>
      <p className="wrap-anywhere">If {sentTo} has an account here, you’ll get a link to choose a new password. It can take a few minutes, and may be in your spam folder.</p>
      {isSample && <p className="text-sm text-muted-foreground">This is a sample shop and its email isn’t fully set up, so the link may not reach every address yet.</p>}
      <div><Button variant="outline" onClick={() => setSentTo('')}>Try again</Button></div>
      {back}
    </Card>
  )
  return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl leading-tight lg:text-5xl">Forgot your password?</h1>
        <p>Write your email and we’ll send you a link to choose a new one.</p>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        {problem && <p role="alert" className="text-destructive">{problem}</p>}
        <Button type="submit" aria-disabled={busy}>{busy ? 'Sending…' : 'Send the link'}</Button>
      </form>
      {back}
    </Card>
  )
}
