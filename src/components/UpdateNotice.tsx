import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'

/**
 * The service worker shows the copy of the shop saved on this device first, then fetches a new version behind it.
 * When one arrives, the page is loaded again if nothing would be lost. Otherwise the customer decides, because it empties the cart.
 */
export function UpdateNotice({ safe }: { safe: boolean }) {
  const [ready, setReady] = useState(false)
  const now = useRef(safe)
  useEffect(() => { now.current = safe }, [safe])

  useEffect(() => {
    const worker = navigator.serviceWorker
    /* Without a controller this is the first visit, so the page is already the newest */
    if (!worker?.controller) return
    const arrived = () => { if (now.current) location.reload(); else setReady(true) }
    /* An installed app can stay open for days, so ask again whenever it is looked at */
    const look = () => { if (!document.hidden) worker.getRegistration().then((r) => r?.update()).catch(() => { /* offline */ }) }
    worker.addEventListener('controllerchange', arrived)
    document.addEventListener('visibilitychange', look)
    return () => { worker.removeEventListener('controllerchange', arrived); document.removeEventListener('visibilitychange', look) }
  }, [])

  return (
    <div role="status">
      {ready && (
        <div className="border-b bg-muted">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
            <p>There’s a new version of the shop. Updating empties the cart.</p>
            <Button onClick={() => location.reload()}>Update now</Button>
          </div>
        </div>
      )}
    </div>
  )
}
