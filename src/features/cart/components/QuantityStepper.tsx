import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** aria-disabled rather than disabled, so the keyboard doesn't lose its place at either end. */
export function QuantityStepper({ value, max, onChange }: { value: number; max: number; onChange: (next: number) => void }) {
  const atMin = value <= 1
  const atMax = value >= max
  return (
    <div role="group" aria-label="Quantity" className="flex items-center gap-1">
      <Button variant="outline" size="icon" className="aria-disabled:opacity-50" aria-label="One fewer" aria-disabled={atMin} onClick={() => atMin || onChange(value - 1)}>
        <Minus aria-hidden="true" />
      </Button>
      <span aria-live="polite" className="min-w-8 text-center tabular-nums">{value}</span>
      <Button variant="outline" size="icon" className="aria-disabled:opacity-50" aria-label="One more" aria-disabled={atMax} onClick={() => atMax || onChange(value + 1)}>
        <Plus aria-hidden="true" />
      </Button>
    </div>
  )
}
