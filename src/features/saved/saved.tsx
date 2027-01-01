import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

/*
 * Products someone saved for later, the last ones they looked at, the ones they are comparing and
 * their last searches. Kept on this device, so no account is needed. Signing out empties them all:
 * someone else may use it next.
 */

const KEYS = { saved: 'shop-saved', seen: 'shop-seen', compared: 'shop-compare', searches: 'shop-searches' }
const SEEN = 12
const SEARCHES = 5
export const compareMost = 4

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

type Saved = { saved: string[]; seen: string[]; toggle: (id: string, name: string) => void; look: (id: string) => void; compared: string[]; compare: (id: string, name: string) => void; searches: string[]; searched: (words: string) => void; clearSearches: () => void; clearSeen: () => void; forget: () => void }

const SavedContext = createContext<Saved | null>(null)

export function useSaved() {
  const value = use(SavedContext)
  if (!value) throw new Error('useSaved must be used inside SavedProvider')
  return value
}

export function SavedProvider({ children }: { children: ReactNode }) {
  const [saved, setSaved] = useState(() => read(KEYS.saved))
  const [seen, setSeen] = useState(() => read(KEYS.seen))
  const [compared, setCompared] = useState(() => read(KEYS.compared).slice(0, compareMost))
  const [searches, setSearches] = useState(() => read(KEYS.searches))

  /* Another tab changed them: show the same here, so the next change doesn't undo it */
  useEffect(() => {
    const follow = () => { setSaved(read(KEYS.saved)); setSeen(read(KEYS.seen)); setCompared(read(KEYS.compared).slice(0, compareMost)); setSearches(read(KEYS.searches)) }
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
  const compare = (id: string, name: string) => {
    const had = compared.includes(id)
    if (!had && compared.length >= compareMost) return void toast(`You can compare ${compareMost} products at once. Remove one first.`, { id: 'compare' })
    const next = had ? compared.filter((c) => c !== id) : [...compared, id]
    setCompared(next)
    keep(KEYS.compared, next)
    toast(had ? `${name} removed from the comparison` : next.length === 1 ? `${name} added. Choose another to compare it with.` : `${name} added to the comparison`, { id: 'compare' })
  }
  const searched = (words: string) => setSearches((was) => {
    const next = [words, ...was.filter((w) => w.toLowerCase() !== words.toLowerCase())].slice(0, SEARCHES)
    keep(KEYS.searches, next)
    return next
  })
  const clearSearches = () => { setSearches([]); keep(KEYS.searches, []) }
  const clearSeen = () => { setSeen([]); keep(KEYS.seen, []) }
  const forget = () => {
    setSaved([])
    setSeen([])
    setCompared([])
    setSearches([])
    try { for (const key of Object.values(KEYS)) localStorage.removeItem(key) } catch { /* storage can be unavailable */ }
  }

  return <SavedContext value={{ saved, seen, toggle, look, compared, compare, searches, searched, clearSearches, clearSeen, forget }}>{children}</SavedContext>
}
