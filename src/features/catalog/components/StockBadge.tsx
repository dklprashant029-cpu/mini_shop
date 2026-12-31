import { Badge } from '@/components/ui/badge'

export function StockBadge({ stock }: { stock: number }) {
  if (stock < 1) return <Badge className="bg-destructive/10 text-destructive">Sold out</Badge>
  if (stock < 4) return <Badge className="bg-warning/10 text-warning">Only {stock} left</Badge>
  return <Badge className="bg-success/10 text-success">In stock</Badge>
}
