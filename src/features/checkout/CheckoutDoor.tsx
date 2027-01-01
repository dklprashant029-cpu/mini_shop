import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { guestsAllowed, useAuth } from '@/features/auth/auth'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'

/** Nobody has to open an account to buy. The guest's user is only made when the order is sent, in CheckoutPage. */
export function CheckoutDoor({ children }: { children: ReactNode }) {
  const { who, loading } = useAuth()
  const { pathname } = useLocation()
  const [guest, setGuest] = useState(false)
  const ask = !who && !loading
  const { data: allowed, loading: asking } = useLoaded(ask ? 'ask' : '', async () => ask && guestsAllowed())
  if (loading) return <p role="status">Checking your account…</p>
  if (who || guest) return children
  if (asking) return <p role="status">Opening the checkout…</p>
  if (!allowed) return <Navigate to="/login" replace state={{ from: pathname }} />
  return <Choose onGuest={() => { setGuest(true); document.getElementById('main')?.focus({ preventScroll: true }) }} from={pathname} />
}

function Choose({ onGuest, from }: { onGuest: () => void; from: string }) {
  useTitle('Check out')
  return (
    <Card className="mx-auto grid max-w-md gap-6 p-6 md:p-8">
      <h1 className="text-2xl leading-tight lg:text-4xl">How would you like to order?</h1>
      <div className="grid gap-2">
        <Button onClick={onGuest}>Order without an account</Button>
        <p className="text-sm text-muted-foreground">You can follow and cancel the order on this device only.</p>
      </div>
      <div className="grid gap-2 border-t pt-6">
        <Button asChild variant="outline"><Link to="/login" state={{ from }}>Sign in</Link></Button>
        <p>New here? <Link to="/signup" state={{ from }} className="inline-flex min-h-11 items-center px-1 text-brand underline underline-offset-4">Create an account</Link></p>
        <p className="text-sm text-muted-foreground">With an account you see your orders on any device, and can write reviews.</p>
      </div>
    </Card>
  )
}
