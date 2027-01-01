import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

/*
 * Products someone saved for later, and the last ones they looked at. Only product IDs, kept on
 * this device, so no account is needed. Signing out empties both: someone else may use it next.
 */

const KEYS = { saved: 'shop-saved', seen: 'shop-seen' }
const SEEN = 12

function read(key: string): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

function keep(key: string, ids: string[]) {
  try { localStorage.setItem(key, JSON.stringify(ids)) } catch { /* storage can be full or unavailable */ }
}

type Saved = { saved: string[]; seen: string[]; toggle: (id: string, name: string) => void; look: (id: string) => void; forget: () => void }

const SavedContext = createContext<Saved | null>(null)

export function useSaved() {
  const value = use(SavedContext)
  if (!value) throw new Error('useSaved must be used inside SavedProvider')
  return value
}

export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(() => read(KEYS.saved))
  const [seen, setSeen] = useState(() => read(KEYS.seen))

  /* Another tab changed them: show the same here, so the next change doesn't undo it */
  useEffect(() => {
    const follow = () => { setSaved(read(KEYS.saved)); setSeen(read(KEYS.seen)) }
    addEventListener('storage', follow)
    return () => removeEventListener('storage', follow)
  }, [])

  const toggle = (id: string, name: string) => {
    const had = saved.includes(id)
    const next = had ? saved.filter((s) => s !== id) : [id, ...saved]
    setSaved(next)
    keep(KEYS.saved, next)
    toast(had ? `${name} removed from your saved products` : `${name} saved for later`, { id: `saved ${id}` })
  }
  const look = (id: string) => setSeen((was) => {
    if (was[0] === id) return was
    const next = [id, ...was.filter((s) => s !== id)].slice(0, SEEN)
    keep(KEYS.seen, next)
    return next
  })
  const forget = () => {
    setSaved([])
    setSeen([])
    try { for (const key of Object.values(KEYS)) localStorage.removeItem(key) } catch { /* storage can be unavailable */ }
  }

  return <SavedContext value={{ saved, seen, toggle, look, forget }}>{children}</SavedContext>
}
