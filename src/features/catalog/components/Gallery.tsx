import { ZoomIn } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { cn } from 'cn'
import { thumb } from '../details'
import type { Product } from '../types'
import { Viewer } from './Viewer'

/** The main photo, which opens larger when pressed, with a row of small ones to choose from when the product has more. `still` leaves out the larger view, for a gallery already in a window. */
export function Gallery({ product, still }: { product: Product; still?: boolean }) {
  const [chosen, setChosen] = useState(0)
  const photos = [product.image_path, ...product.more_photos]
  const now = Math.min(chosen, photos.length - 1)
  const words = now === 0 ? product.image_alt : `${product.name}, photo ${now + 1} of ${photos.length}`
  const turn = (by: number) => setChosen((now + by + photos.length) % photos.length)
  const photo = <img key={photos[now]} src={photos[now]} alt={words} width={400} height={300} className="aspect-4/3 w-full animate-in object-cover duration-300 fade-in" />
  return (
    <div className="grid min-w-0 gap-2 self-start">
      <Dialog.Root>
        {still ? <div className="overflow-hidden rounded-md bg-muted">{photo}</div> : (
          <Dialog.Trigger className="group relative block w-full overflow-hidden rounded-lg border bg-muted shadow-card">
            {photo}
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-semibold"><ZoomIn className="size-4" aria-hidden="true" />See it larger</span>
          </Dialog.Trigger>
        )}
        {still ? null : <Viewer name={product.name} src={photos[now]} words={words} now={now} count={photos.length} turn={turn} />}
      </Dialog.Root>
      {photos.length > 1 && (
        <div role="group" aria-label="Photos" className="grid grid-cols-5 gap-2">
          {photos.map((path, i) => (
            <button key={path} type="button" aria-label={`Photo ${i + 1} of ${photos.length}`} aria-pressed={i === now} onClick={() => setChosen(i)}
              className={cn('min-h-11 overflow-hidden rounded-md border-2 bg-muted', i === now ? 'border-brand' : 'border-transparent hover:border-input')}>
              <img src={thumb(path)} alt="" width={120} height={120} className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
