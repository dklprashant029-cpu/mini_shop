import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useTitle } from '@/lib/use-title'
import { confirmUrl, explain, useAuth } from './auth'
import { Field } from '@/components/Field'
import { ResendEmail } from './components/ResendEmail'

export function SignupPage() {
  const { user, loading } = useAuth()
  const { state } = useLocation()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [sentTo, setSentTo] = useState('')
  useTitle('Create an account')

  if (user) return <Navigate to={state?.from ?? '/account'} replace />
  if (loading) return <p role="status">Checking your account…</p>

  const signIn = <Link to="/login" state={state} className="inline-flex min-h-11 items-center px-1 text-brand underline underline-offset-4">Sign in</Link>

  /* The same words whether or not the address already has an account */
  if (sentTo) return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-4">
      <h1 ref={(el) => el?.focus()} tabIndex={-1} className="text-3xl leading-tight outline-none lg:text-5xl">Check your email</h1>
      <p className="wrap-anywhere">If {sentTo} is new here, we’ve sent it a link. Open the link to finish creating your account.</p>
      <ResendEmail email={sentTo} />
      <p>Already have an account? {signIn}</p>
    </Card>
  )

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email')).trim()
    setBusy(true)
    setProblem('')
    const error = supabase
      ? (await supabase.auth.signUp({ email, password: String(form.get('password')), options: { emailRedirectTo: confirmUrl() } })).error
      : {}
    if (error) setProblem(explain(error))
    else setSentTo(email)
    setBusy(false)
  }

  return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl leading-tight lg:text-5xl">Create an account</h1>
        <p>We’ll email you a link to confirm your address. We only use your email for your account.</p>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." />
        {problem && <p role="alert" className="text-destructive">{problem}</p>}
        <Button type="submit" aria-disabled={busy}>{busy ? 'Creating…' : 'Create account'}</Button>
      </form>
      <p>Already have an account? {signIn}</p>
    </Card>
  )
}
