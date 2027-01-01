import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useIsAdmin } from '@/features/admin/admin'
import { useCart } from '@/features/cart/cart'
import { unanswered } from '@/features/checkout/payment'
import { useSaved } from '@/features/saved/saved'
import { useWaiting, WaitingCount } from '@/features/seller/waiting'
import { supabase } from '@/lib/supabase'
import { useTitle } from '@/lib/use-title'
import { explain, recovery, useAuth } from './auth'

export function AccountPage() {
  const { user } = useAuth()
  const { clear } = useCart()
  const { forget } = useSaved()
  const { data: isAdmin } = useIsAdmin()
  const { shop, ours } = useWaiting()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  useTitle('Your account')

  const signOut = async () => {
    if (busy || !supabase) return
    setBusy(true)
    setProblem('')
    /* Only this browser; other devices stay signed in */
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) { setProblem(explain(error)); setBusy(false) }
    else { clear(); forget(); unanswered.done(); recovery.done() } /* someone else may use this browser next */
  }

  return (
    <Card className="mx-auto grid max-w-md p-6 md:p-8 justify-items-start gap-4">
      <h1 className="text-2xl leading-tight lg:text-4xl">Your account</h1>
      <p className="wrap-anywhere">You’re signed in as <strong>{user?.email}</strong>.</p>
      <Button asChild><Link to="/orders">My orders</Link></Button>
      <Button asChild variant="outline"><Link to="/saved">Saved products</Link></Button>
      <Button asChild variant="outline"><Link to="/sell">Sell your products</Link></Button>
      {shop !== null && <Button asChild variant="outline"><Link to="/sell/orders">Shop orders <WaitingCount count={shop} /></Link></Button>}
      {isAdmin && <Button asChild variant="outline"><Link to="/admin/dashboard">Dashboard <WaitingCount count={ours} /></Link></Button>}
      {isAdmin && <Button asChild variant="outline"><Link to="/admin">Manage products</Link></Button>}
      {isAdmin && <Button asChild variant="outline"><Link to="/admin/shops">Manage shops</Link></Button>}
      <Button variant="outline" aria-disabled={busy} onClick={signOut}>{busy ? 'Signing out…' : 'Sign out'}</Button>
      <p className="text-sm text-muted-foreground">Signing out also empties the cart and your saved products on this device.</p>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
    </Card>
  )
}
