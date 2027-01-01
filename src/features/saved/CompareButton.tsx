import { Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Product } from '@/features/catalog/types'
import { cn } from 'cn'
import { useSaved } from './saved'

/** Puts a product in the comparison, or takes it out. `words` shows the label too. */
export function CompareButton({ product, words, className }: { product: Product; words?: boolean; className?: string }) {
  const { compared, compare } = useSaved()
  const on = compared.includes(product.id)
  return (
    <Button variant="outline" size={words ? 'default' : 'icon'} aria-pressed={on} aria-label={`Compare: ${product.name}`} className={cn(on && 'border-brand bg-brand/10 text-brand', className)} onClick={() => compare(product.id, product.name)}>
      <Scale aria-hidden="true" />{words && (on ? 'Comparing' : 'Compare')}
    </Button>
  )
}
