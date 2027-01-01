import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useRef, useState, type PointerEvent } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'

/** The photo filling the screen. Pressing it zooms to that spot; dragging or scrolling moves around. A sideways swipe turns to the next one. */
export function Viewer({ name, src, words, now, count, turn }: { name: string; src: string; words: string; now: number; count: number; turn: (by: number) => void }) {
  const [near, setNear] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const from = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const many = count > 1
  const next = (by: number) => { setNear(false); turn(by) }

  /* x and y are how far across and down the photo to look, from 0 to 1 */
  const zoom = (x = 0.5, y = 0.5) => {
    setNear(!near)
    if (!near) requestAnimationFrame(() => { const b = box.current; b?.scrollTo(x * b.scrollWidth - b.clientWidth / 2, y * b.scrollHeight - b.clientHeight / 2) })
  }
  const down = (e: PointerEvent) => { from.current = { x: e.clientX, y: e.clientY, moved: false } }
  const move = (e: PointerEvent) => {
    const f = from.current
    if (!f) return
    if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > 6) f.moved = true
    /* Fingers scroll by themselves */
    if (near && f.moved && e.pointerType === 'mouse') { box.current?.scrollBy(-e.movementX, -e.movementY) }
  }
  const up = (e: PointerEvent<HTMLElement>) => {
    const f = from.current
    from.current = null
    if (!f) return
    const across = e.clientX - f.x
    if (!f.moved) { const r = e.currentTarget.getBoundingClientRect(); zoom((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) }
    else if (!near && many && e.pointerType !== 'mouse' && Math.abs(across) > 50) next(across < 0 ? 1 : -1)
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 animate-in bg-navy/90 fade-in" />
      <Dialog.Content aria-describedby={undefined} className="dark fixed inset-0 z-50 flex animate-in flex-col gap-2 p-4 text-foreground outline-none fade-in zoom-in-95"
        onKeyDown={(e) => { if (near || !many) return; if (e.key === 'ArrowLeft') next(-1); if (e.key === 'ArrowRight') next(1) }}>
        <div className="flex items-center justify-between gap-2">
          <Dialog.Title className="min-w-0 grow text-lg wrap-anywhere">{name}</Dialog.Title>
          <Button variant="outline" aria-pressed={near} onClick={() => zoom()}>{near ? <ZoomOut aria-hidden="true" /> : <ZoomIn aria-hidden="true" />}Zoom</Button>
          <Dialog.Close asChild><Button variant="outline" size="icon" aria-label="Close"><X aria-hidden="true" /></Button></Dialog.Close>
        </div>
        <div ref={box} tabIndex={near ? 0 : -1} role={near ? 'group' : undefined} aria-label={near ? 'Zoomed photo. Scroll to move around' : undefined} className={cn('min-h-0 flex-1 overscroll-contain', near ? 'overflow-auto' : 'touch-pan-y overflow-hidden')}>
          <img src={src} alt={words} draggable={false} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { from.current = null }} onPointerLeave={() => { from.current = null }}
            className={cn('object-contain select-none', near ? 'h-[250%] w-[250%] max-w-none cursor-grab active:cursor-grabbing' : 'h-full w-full cursor-zoom-in')} />
        </div>
        {many && (
          <div className="flex items-center justify-center gap-4">
            <Button variant="outline" size="icon" aria-label="Previous photo" onClick={() => next(-1)}><ChevronLeft aria-hidden="true" /></Button>
            <span role="status">{now + 1} of {count}</span>
            <Button variant="outline" size="icon" aria-label="Next photo" onClick={() => next(1)}><ChevronRight aria-hidden="true" /></Button>
          </div>
        )}
      </Dialog.Content>
    </Dialog.Portal>
  )
}
