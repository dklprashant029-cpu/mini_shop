import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Product } from '@/features/catalog/types'
import { cn } from 'cn'
import { useSaved } from './saved'

/** A heart that saves a product for later. `words` shows the label too. */
export function SaveButton({ product, words, className }: { product: Product; words?: boolean; className?: string }) {
  const { saved, toggle } = useSaved()
  const on = saved.includes(product.id)
  return (
    <Button variant="outline" size={words ? 'default' : 'icon'} aria-pressed={on} aria-label={`Save for later: ${product.name}`} className={cn(on && 'text-brand', className)} onClick={() => toggle(product.id, product.name)}>
      <Heart key={String(on)} className={on ? 'animate-in fill-current duration-300 zoom-in-50' : ''} aria-hidden="true" />{words && (on ? 'Saved' : 'Save')}
    </Button>
  )
}
