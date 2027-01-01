import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import type { Product } from '../types'

/** The main photo, which opens larger when pressed, with a row of small ones to choose from when the product has more. */
export function Gallery({ product }: { product: Product }) {
  const [chosen, setChosen] = useState(0)
  const photos = [product.image_path, ...product.more_photos]
  const now = Math.min(chosen, photos.length - 1)
  const words = now === 0 ? product.image_alt : `${product.name}, photo ${now + 1} of ${photos.length}`
  const turn = (by: number) => setChosen((now + by + photos.length) % photos.length)
  return (
    <div className="grid min-w-0 gap-2 self-start">
      <Dialog.Root>
        <Dialog.Trigger className="group relative block w-full overflow-hidden rounded-lg border bg-muted shadow-card">
          <img key={photos[now]} src={photos[now]} alt={words} width={400} height={300} className="aspect-4/3 w-full animate-in object-cover duration-300 fade-in" />
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm font-semibold"><ZoomIn className="size-4" aria-hidden="true" />See it larger</span>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 animate-in bg-navy/90 fade-in" />
          <Dialog.Content aria-describedby={undefined} className="dark fixed inset-0 z-50 flex animate-in flex-col gap-2 p-4 text-foreground outline-none fade-in zoom-in-95"
            onKeyDown={(e) => { if (photos.length > 1 && e.key === 'ArrowLeft') turn(-1); if (photos.length > 1 && e.key === 'ArrowRight') turn(1) }}>
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="min-w-0 text-lg wrap-anywhere">{product.name}</Dialog.Title>
              <Dialog.Close asChild><Button variant="outline" size="icon" aria-label="Close"><X aria-hidden="true" /></Button></Dialog.Close>
            </div>
            <img src={photos[now]} alt={words} className="min-h-0 w-full flex-1 object-contain" />
            {photos.length > 1 && (
              <div className="flex items-center justify-center gap-4">
                <Button variant="outline" size="icon" aria-label="Previous photo" onClick={() => turn(-1)}><ChevronLeft aria-hidden="true" /></Button>
                <span role="status">{now + 1} of {photos.length}</span>
                <Button variant="outline" size="icon" aria-label="Next photo" onClick={() => turn(1)}><ChevronRight aria-hidden="true" /></Button>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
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
