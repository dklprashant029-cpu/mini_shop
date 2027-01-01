import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useTitle } from '@/lib/use-title'
import { badLink, explain, useAuth } from './auth'
import { Field } from '@/components/Field'
import { ResendEmail } from './components/ResendEmail'

export function LoginPage() {
  const { user, who, loading } = useAuth()
  const { state } = useLocation()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [unconfirmed, setUnconfirmed] = useState('')
  useTitle('Sign in')

  /* Also what happens after signing in: back to the page they came from */
  if (user) return <Navigate to={state?.from ?? '/account'} replace />
  if (loading) return <p role="status">Checking your account…</p>

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email')).trim()
    setBusy(true)
    setProblem('')
    setUnconfirmed('')
    const error = supabase ? (await supabase.auth.signInWithPassword({ email, password: String(form.get('password')) })).error : {}
    if (error) {
      setProblem(explain(error))
      if ('code' in error && error.code === 'email_not_confirmed') setUnconfirmed(email)
    }
    setBusy(false)
  }

  return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl leading-tight lg:text-4xl">Welcome back</h1>
        <p>Sign in to your account. Anything in your cart stays there.</p>
      </div>
      {badLink && <p role="alert">That link has expired or was already used. To confirm your email, sign in and we can send a new one. To choose a new password, ask for a new link below.</p>}
      {who && <p className="rounded-lg border bg-muted p-4">You have ordered on this device without an account. Signing in hides <Link to="/orders" className="text-brand underline underline-offset-4">those orders</Link> for good, so finish with them first.</p>}
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {problem && <p role="alert" className="text-destructive">{problem}</p>}
        <Button type="submit" aria-disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      <p><Link to="/forgot" state={state} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">Forgot your password?</Link></p>
      {unconfirmed && <ResendEmail email={unconfirmed} />}
      <p>New here? <Link to="/signup" state={state} className="inline-flex min-h-11 items-center px-1 text-brand underline underline-offset-4">Create an account</Link></p>
    </Card>
  )
}
