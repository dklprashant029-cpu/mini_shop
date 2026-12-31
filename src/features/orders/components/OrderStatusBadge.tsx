import { Badge } from '@/components/ui/badge'
import type { OrderStatus } from '../orders'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === 'paid') return <Badge variant="outline" className="text-success">Paid</Badge>
  if (status === 'failed') return <Badge variant="outline" className="text-destructive">Payment failed</Badge>
  return <Badge variant="outline">Payment pending</Badge>
}
