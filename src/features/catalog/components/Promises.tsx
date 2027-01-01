import { Banknote, PackageOpen, ReceiptText, Undo2 } from 'lucide-react'
import { onlinePayment } from '@/features/checkout/payment'
import { returnDays } from '../shop-data'

/* Only what the shop really does. Change these together with the facts on the product page */
const promises = [
  onlinePayment ? { icon: Banknote, title: 'Cash or Khalti', text: 'Choose at checkout' } : { icon: Banknote, title: 'Cash on delivery', text: 'Pay when it arrives' },
  { icon: ReceiptText, title: 'No added fees', text: 'The price you see is what you pay' },
  { icon: Undo2, title: 'Free to cancel', text: 'Until your order is sent' },
  { icon: PackageOpen, title: `${returnDays}-day returns`, text: 'If it’s damaged or not what you ordered' },
]

export function Promises() {
  return (
    <section aria-label="Shopping here" className="mt-4 grid grid-cols-2 gap-4 rounded-lg border bg-card p-4 lg:grid-cols-4 lg:p-6">
      {promises.map(({ icon: Icon, title, text }) => (
        <div key={title} className="flex flex-col gap-2 md:flex-row md:gap-3">
          <Icon className="size-6 shrink-0 text-brand" aria-hidden="true" />
          <div><p className="leading-snug font-bold">{title}</p><p className="text-sm text-muted-foreground">{text}</p></div>
        </div>
      ))}
    </section>
  )
}
