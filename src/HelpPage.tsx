import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { contact, returnPolicy } from '@/features/catalog/shop-data'
import { onlinePayment } from '@/features/checkout/payment'
import { useTitle } from '@/lib/use-title'

const a = 'font-semibold text-brand underline underline-offset-4'

/* Only what the shop really does today. Nothing here may promise a delivery date, because none is set anywhere */
const answers: [string, ReactNode][] = [
  ['How much is delivery?', 'Nothing. The total you see at checkout is all you pay.'],
  ['Where do you deliver?', 'Choose your district at checkout and write the full address, with a landmark if it helps. The shop that sells the item brings it, and may call you first.'],
  ['When will it arrive?', <>We don’t give a date when you order, because each shop sends its own items. <Link to="/orders" className={a}>Your orders</Link> shows when each item has been sent and delivered.</>],
  ['How do I pay?', onlinePayment ? 'In cash when it arrives, or online with Khalti.' : 'In cash when it arrives. If your items come from different shops, each one collects its own part.'],
  ['Can I cancel?', <>Yes, free, until an item is sent. Open the order in <Link to="/orders" className={a}>Your orders</Link> and press Cancel order.</>],
  ...(returnPolicy ? [['Can I return something?', <>{returnPolicy} Ask from the order’s page in <Link to="/orders" className={a}>Your orders</Link>, and the shop will answer there.</>] as [string, ReactNode]] : []),
  ['Is there a warranty?', 'If a product has one, it is written on its page. If nothing is written there, the shop hasn’t stated one.'],
]

export function HelpPage() {
  useTitle('Help', 'How delivery, payment, cancelling and returns work.')
  const reach = [contact.phone && <a key="p" href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`} className={`${a} inline-flex min-h-11 items-center`}>{contact.phone}</a>, contact.email && <a key="e" href={`mailto:${contact.email}`} className={`${a} inline-flex min-h-11 items-center`}>{contact.email}</a>].filter(Boolean)
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl leading-tight lg:text-4xl">Delivery, returns and help</h1>
      <div className="mt-6 divide-y border-y">
        {answers.map(([question, answer], i) => (
          <details key={question} open={i === 0} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold [&::-webkit-details-marker]:hidden">{question}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
            <p className="max-w-prose pb-5 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
      {reach.length > 0 && (
        <section aria-labelledby="reach" className="mt-10">
          <h2 id="reach" className="text-2xl">Talk to us</h2>
          <div className="mt-2 flex flex-wrap gap-x-6">{reach}</div>
          {contact.hours && <p className="text-muted-foreground">{contact.hours}</p>}
        </section>
      )}
    </div>
  )
}
