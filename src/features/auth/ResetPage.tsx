import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useTitle } from '@/lib/use-title'
import { explain, recovery, useAuth } from './auth'

/** Chooses a new password. Only for people who came from the emailed link: being signed in isn't enough. */
export function ResetPage() {
  const { user, loading } = useAuth()
  const go = useNavigate()
  const [allowed] = useState(recovery.active)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  useTitle('Choose a new password')
  if (loading) return <p role="status">Checking your link…</p>
  if (!user || !allowed) return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 justify-items-start gap-4">
      <h1 className="text-3xl leading-tight lg:text-5xl">You need a new link</h1>
      <p>To choose a new password, open the link in the email we send you. Each link works once, and for a short time.</p>
      <Button asChild><Link to="/forgot">Send me a link</Link></Button>
    </Card>
  )

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy || !supabase) return
    const password = String(new FormData(e.currentTarget).get('password'))
    setBusy(true)
    setProblem('')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      setProblem(explain(error))
      setBusy(false)
      return
    }
    recovery.done()
    /* Somebody else may know the old password. The new one counts even if this fails */
    const { error: still } = await supabase.auth.signOut({ scope: 'others' })
    if (still) console.warn('Other devices may still be signed in:', still)
    toast('Your new password is saved')
    go('/account', { replace: true })
  }

  return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl leading-tight lg:text-5xl">Choose a new password</h1>
        <p className="wrap-anywhere">For <strong>{user.email}</strong>. Your other devices will be signed out.</p>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        {/* So a password manager saves it for the right account */}
        <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
        <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} required hint="At least 8 characters." />
        {problem && <p role="alert" className="text-destructive">{problem}</p>}
        <Button type="submit" aria-disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</Button>
      </form>
    </Card>
  )
}
