import { Check } from 'lucide-react'
import { useEffect, useState, type ComponentProps } from 'react'
import { Button } from '@/components/ui/button'

/** Adds to the cart and says so for a moment. */
export function AddButton({ onAdd, children, ...rest }: ComponentProps<typeof Button> & { onAdd: () => void }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => setDone(false), 2000)
    return () => clearTimeout(timer)
  }, [done])
  return <Button {...rest} onClick={() => { onAdd(); setDone(true) }}>{done && !rest.disabled ? <><Check className="animate-in duration-300 zoom-in-50" aria-hidden="true" />Added</> : children}</Button>
}
