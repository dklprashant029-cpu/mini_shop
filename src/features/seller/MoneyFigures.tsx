import { PriceTag } from '@/features/catalog/components/PriceTag'
import type { Money } from './sales'

/** What a shop has sold, and how that becomes what it is owed. */
export function MoneyFigures({ money }: { money: Money }) {
  const rows = [['Sold online', money.sales_paisa], ['Cash collected by the shop', money.cash_paisa], ['Commission', money.commission_paisa], ['Already sent', money.sent_paisa]] as const
  return (
    <dl className="grid w-full gap-2">
      {rows.map(([label, paisa]) => <div key={label} className="flex flex-wrap justify-between gap-x-4"><dt>{label}</dt><dd><PriceTag paisa={paisa} /></dd></div>)}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-t pt-2 text-xl font-bold"><dt>{money.owed_paisa < 0 ? 'Commission the shop owes' : 'Still owed to the shop'}</dt><dd><PriceTag paisa={Math.abs(money.owed_paisa)} /></dd></div>
    </dl>
  )
}
