import { Badge } from '@/components/ui/badge'
import type { OrderStatus } from '../orders'

export function OrderStatusBadge({ status, onTheWay = false }: { status: OrderStatus; onTheWay?: boolean }) {
  if (onTheWay) return <Badge className="bg-brand/10 text-brand">On the way</Badge>
  if (status === 'placed') return <Badge className="bg-warning/10 text-warning">Pay on delivery</Badge>
  if (status === 'delivered') return <Badge className="bg-success/10 text-success">Delivered</Badge>
  if (status === 'cancelled') return <Badge className="bg-destructive/10 text-destructive">Cancelled</Badge>
  if (status === 'paid') return <Badge className="bg-success/10 text-success">Paid</Badge>
  if (status === 'failed') return <Badge className="bg-destructive/10 text-destructive">Payment failed</Badge>
  return <Badge className="bg-warning/10 text-warning">Payment pending</Badge>
}
