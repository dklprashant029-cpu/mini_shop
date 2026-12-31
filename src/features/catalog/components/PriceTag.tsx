import { formatNpr } from '@/lib/money'

export function PriceTag({ paisa }: { paisa: number }) {
  return <span className="font-bold whitespace-nowrap tabular-nums">{formatNpr(paisa)}</span>
}
