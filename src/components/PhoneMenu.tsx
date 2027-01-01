import { ChevronDown, Menu } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { shopUrl } from '@/features/catalog/filters'
import { useMenu } from '@/features/catalog/menu'

/** The same ways into the shop as the category bar, for phones and tablets. */
export function PhoneMenu({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const { kinds, devices, brands } = useMenu()
  const line = 'flex min-h-12 items-center gap-3 font-semibold wrap-anywhere'
  const to = (address: string, label: ReactNode, inner?: boolean) => <Link key={address} to={address} onClick={() => setOpen(false)} className={inner ? 'flex min-h-11 items-center pl-8 wrap-anywhere' : line}>{label}</Link>
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Browse the shop" className={className}><Menu className="size-5" aria-hidden="true" /></Button></SheetTrigger>
      <SheetContent side="left" overlayClassName="bg-foreground/40 duration-300 dark:bg-background/70" className="w-[calc(100%-3rem)] gap-0 bg-card data-[state=open]:duration-300 sm:max-w-sm">
        <SheetHeader className="border-b pr-16"><SheetTitle className="text-2xl">Browse</SheetTitle><SheetDescription className="sr-only">Categories, devices, brands and help</SheetDescription></SheetHeader>
        <nav aria-label="Browse" className="grow divide-y overflow-y-auto overscroll-contain px-4">
          {to('/shop', 'All products')}
          {kinds.map((c) => (
            <Fold key={c.id} line={line} label={<><c.icon className="size-5 text-brand" aria-hidden="true" />{c.label}</>}>
              {to(shopUrl({ category: [c.id] }), `All ${c.label.toLowerCase()} (${c.all.length})`, true)}
              {c.devices.map((d) => to(shopUrl({ category: [c.id], device: [d.id] }), `For ${d.label}`, true))}
              {c.brands.slice(0, 5).map((b) => to(shopUrl({ category: [c.id], brand: [b] }), b, true))}
            </Fold>
          ))}
          {devices.length > 0 && <Fold line={line} label="Shop by device">{devices.map((d) => to(shopUrl({ device: [d.id] }), d.label, true))}</Fold>}
          {brands.length > 1 && <Fold line={line} label="Brands">{brands.map((b) => to(shopUrl({ brand: [b] }), b, true))}</Fold>}
          {to('/saved', 'Saved and recently viewed')}
          {to('/compare', 'Compare products')}
          {to('/orders', 'Your orders')}
          {to('/help', 'Delivery, returns and help')}
        </nav>
      </SheetContent>
    </Sheet>
  )
}

const Fold = ({ label, line, children }: { label: ReactNode; line: string; children: ReactNode }) => (
  <details className="group">
    <summary className={`${line} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>{label}<ChevronDown className="ml-auto size-5 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
    <div className="pb-2">{children}</div>
  </details>
)
