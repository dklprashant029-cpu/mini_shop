import { Button } from '@/components/ui/button'
import { useProducts } from '../products'

/** Says on every page that the prices are saved ones. It stays until today's have loaded. */
export function OfflineNotice() {
  const { savedAt, busy, retry } = useProducts()
  const when = savedAt && new Date(savedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <div className={when ? 'border-b bg-muted' : undefined}>
      <div className={when ? 'mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2' : undefined}>
        {/* Always on the page, so screen readers notice when the words appear. The button is outside it, or they would read out every try */}
        <p role="status" className="max-w-prose">
          {when && <><strong>You’re offline.</strong> These prices and stock were saved on {when} and may have changed. Checkout is off until you’re back online.</>}
        </p>
        {when && <Button variant="outline" aria-disabled={busy} onClick={retry}>{busy ? 'Trying…' : 'Try again'}</Button>}
      </div>
    </div>
  )
}
