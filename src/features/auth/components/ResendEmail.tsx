import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { confirmUrl, explain } from '../auth'

export function ResendEmail({ email }: { email: string }) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const send = async () => {
    if (busy || !supabase) return
    setBusy(true)
    setNote('')
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmUrl() } })
    setNote(error ? explain(error) : 'Sent. Check your inbox and spam folder.')
    setBusy(false)
  }
  return (
    <div className="grid justify-items-start gap-2">
      <Button type="button" variant="outline" aria-disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send the email again'}</Button>
      <p role="status">{note}</p>
    </div>
  )
}
