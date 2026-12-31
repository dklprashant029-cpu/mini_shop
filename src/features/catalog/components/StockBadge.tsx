import { Badge } from '@/components/ui/badge'

export function StockBadge({ stock }: { stock: number }) {
  if (stock < 1) return <Badge variant="outline" className="text-destructive">Sold out</Badge>
  if (stock < 4) return <Badge variant="outline">Only {stock} left</Badge>
  return <Badge variant="outline" className="text-success">In stock</Badge>
}
