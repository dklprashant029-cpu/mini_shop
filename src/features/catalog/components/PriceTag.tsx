import { formatNpr } from '@/lib/money'

export function PriceTag({ paisa }: { paisa: number }) {
  return <span className="font-semibold whitespace-nowrap tabular-nums">{formatNpr(paisa)}</span>
}
