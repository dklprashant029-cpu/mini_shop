import { useState } from 'react'
import { cn } from 'cn'
import type { Product } from '../types'

/** The main photo, with a row of small ones to choose from when the product has more. */
export function Gallery({ product }: { product: Product }) {
  const [chosen, setChosen] = useState(0)
  const photos = [product.image_path, ...product.more_photos]
  const now = Math.min(chosen, photos.length - 1)
  return (
    <div className="grid min-w-0 gap-2 self-start">
      <div className="rounded-lg border bg-muted p-2 shadow-card md:p-3">
        <img src={photos[now]} alt={now === 0 ? product.image_alt : `${product.name}, photo ${now + 1} of ${photos.length}`} width={400} height={300} className="aspect-4/3 w-full rounded-md object-cover" />
      </div>
      {photos.length > 1 && (
        <div role="group" aria-label="Photos" className="grid grid-cols-5 gap-2">
          {photos.map((path, i) => (
            <button key={path} type="button" aria-label={`Photo ${i + 1} of ${photos.length}`} aria-pressed={i === now} onClick={() => setChosen(i)}
              className={cn('min-h-11 overflow-hidden rounded-md border-2 bg-muted', i === now ? 'border-brand' : 'border-transparent hover:border-input')}>
              <img src={path} alt="" width={120} height={120} className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
