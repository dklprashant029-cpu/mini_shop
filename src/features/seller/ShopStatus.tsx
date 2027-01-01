import { Badge } from '@/components/ui/badge'
import type { Shop } from './shops'

const looks: Record<Shop['status'], { label: string; tint: string }> = {
  pending: { label: 'Waiting for approval', tint: 'bg-warning/10 text-warning' },
  approved: { label: 'Approved', tint: 'bg-success/10 text-success' },
  refused: { label: 'Not approved', tint: 'bg-destructive/10 text-destructive' },
  suspended: { label: 'Suspended', tint: 'bg-destructive/10 text-destructive' },
}

export const ShopStatus = ({ status }: Pick<Shop, 'status'>) => <Badge variant="secondary" className={looks[status].tint}>{looks[status].label}</Badge>
