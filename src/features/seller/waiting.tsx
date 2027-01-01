import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/auth'
import { fetchWaiting, type Waiting } from './sales'

const nobody: Waiting = { shop: null, ours: null }
const WaitingContext = createContext<Waiting & { refresh: () => void }>({ ...nobody, refresh: () => {} })

/** How many orders are waiting for this person's shop, and for our own products if they are an admin. */
export const useWaiting = () => use(WaitingContext)

/**
 * Asks when someone signs in, then every minute while the page is being looked at, but only for
 * people who sell. If the shop can't be reached the last number stays: it is only a reminder.
 */
export function WaitingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const id = user?.id ?? ''
  const [got, setGot] = useState({ id: '', waiting: nobody })
  const newest = useRef(0)
  const refresh = useCallback(() => {
    const mine = ++newest.current
    if (!id) return
    /* An older answer that arrives late must not replace a newer one */
    fetchWaiting().then((waiting) => { if (mine === newest.current) setGot({ id, waiting }) }, (error) => console.warn('Could not count the orders:', error))
  }, [id])
  const waiting = got.id === id ? got.waiting : nobody
  const buysOnly = got.id === id && waiting.shop === null && waiting.ours === null

  useEffect(refresh, [refresh])
  useEffect(() => {
    if (!id || buysOnly) return
    const look = () => { if (!document.hidden) refresh() }
    const timer = setInterval(look, 60_000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look) }
  }, [id, buysOnly, refresh])

  return <WaitingContext value={{ ...waiting, refresh }}>{children}</WaitingContext>
}

/** The number itself. Shows nothing when no order is waiting. */
export function WaitingCount({ count, className = '' }: { count: number | null; className?: string }) {
  if (!count) return null
  return (
    <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-bold text-card ${className}`}>
      {count > 99 ? '99+' : count}<span className="sr-only"> {count === 1 ? 'order' : 'orders'} waiting</span>
    </span>
  )
}
