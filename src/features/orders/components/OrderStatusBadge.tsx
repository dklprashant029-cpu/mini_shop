import { Badge } from '@/components/ui/badge'
import type { OrderStatus } from '../orders'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === 'paid') return <Badge className="bg-success/10 text-success">Paid</Badge>
  if (status === 'failed') return <Badge className="bg-destructive/10 text-destructive">Payment failed</Badge>
  return <Badge className="bg-warning/10 text-warning">Payment pending</Badge>
}
