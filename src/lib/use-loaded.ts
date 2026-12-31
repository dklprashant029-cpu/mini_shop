import { useEffect, useState } from 'react'

/** Loads something when the page opens, and again when `key` changes. Answers for an old key are ignored. */
export function useLoaded<T>(key: string, load: () => Promise<T>) {
  const [got, setGot] = useState<{ key: string; data?: T; failed?: boolean }>()
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let current = true
    load().then(
      (data) => { if (current) setGot({ key, data }) },
      (error) => { if (current) { console.warn('Could not load:', error); setGot({ key, failed: true }) } },
    )
    return () => { current = false }
  }, [key, attempt])
  const now = got?.key === key ? got : undefined
  return { loading: !now, failed: !!now?.failed, data: now?.data, retry: () => { setGot(undefined); setAttempt((n) => n + 1) } }
}
