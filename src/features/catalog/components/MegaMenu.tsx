import { ArrowRight, ChevronDown, type LucideIcon } from 'lucide-react'
import { NavigationMenu } from 'radix-ui'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { cardSizes, smaller } from '../details'
import { shopUrl } from '../filters'
import { useMenu } from '../menu'
import { Price } from './Price'

const top = 'flex min-h-11 items-center gap-1 rounded-md px-3 text-sm font-semibold hover:bg-muted aria-[current]:text-brand aria-[current]:shadow-[inset_0_-2px_0_var(--brand)] data-[state=open]:bg-muted'

/** The category bar on desktop. Each name opens a panel, by pointing at it, pressing it or with the keyboard. Phones have PhoneMenu. */
export function MegaMenu() {
  const { kinds, devices, brands } = useMenu()
  const { pathname, search } = useLocation()
  const query = new URLSearchParams(pathname === '/shop' ? search : '')
  if (kinds.length === 0) return null
  return (
    <NavigationMenu.Root aria-label="Categories" delayDuration={120} className="relative z-30 hidden border-b bg-card lg:block">
      <NavigationMenu.List className="mx-auto flex w-full max-w-7xl px-1">
        <NavigationMenu.Item>
          <NavigationMenu.Link asChild><Link to="/shop" aria-current={pathname === '/shop' && !search ? 'page' : undefined} className={top}>All products</Link></NavigationMenu.Link>
        </NavigationMenu.Item>
        {kinds.map((c) => (
          <Item key={c.id} label={c.label} here={query.getAll('category').includes(c.id)}>
            <div className="grid grid-cols-[14rem_1fr] gap-10">
              <div className="grid content-start gap-5">
                <ToAll to={shopUrl({ category: [c.id] })}>All {c.label.toLowerCase()} ({c.all.length})</ToAll>
                {c.devices.length > 0 && <Group title="Works with" links={c.devices.map((d) => ({ to: shopUrl({ category: [c.id], device: [d.id] }), label: d.label, icon: d.icon }))} />}
                {c.brands.length > 0 && <Group title="Brands" links={c.brands.slice(0, 5).map((b) => ({ to: shopUrl({ category: [c.id], brand: [b] }), label: b }))} />}
                {c.deals > 0 && <ToAll to={shopUrl({ category: [c.id], deal: true })}>{c.deals === 1 ? '1 price drop' : `${c.deals} price drops`}</ToAll>}
              </div>
              <ul aria-label={`New in ${c.label.toLowerCase()}`} className="grid grid-cols-3 gap-4">
                {c.shown.map((p) => (
                  <li key={p.id} className="min-w-0">
                    <NavigationMenu.Link asChild>
                      <Link to={`/product/${p.id}`} className="group grid gap-1 rounded-md">
                        <span className="overflow-hidden rounded-md bg-muted"><img src={p.image_path} srcSet={smaller(p.image_path)} sizes={cardSizes} alt="" width={400} height={300} className="aspect-4/3 w-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
                        <span className="pt-1 font-semibold wrap-anywhere group-hover:text-brand">{p.name}</span>
                        <span><Price product={p} /></span>
                      </Link>
                    </NavigationMenu.Link>
                  </li>
                ))}
              </ul>
            </div>
          </Item>
        ))}
        {devices.length > 0 && <Item label="Shop by device" here={query.has('device') && !query.has('category')}><Group across links={devices.map((d) => ({ to: shopUrl({ device: [d.id] }), label: d.label, icon: d.icon }))} /></Item>}
        {brands.length > 1 && <Item label="Brands" here={query.has('brand') && !query.has('category')}><Group across links={brands.map((b) => ({ to: shopUrl({ brand: [b] }), label: b }))} /></Item>}
      </NavigationMenu.List>
    </NavigationMenu.Root>
  )
}

function Item({ label, here, children }: { label: string; here: boolean; children: ReactNode }) {
  return (
    <NavigationMenu.Item>
      <NavigationMenu.Trigger aria-current={here ? 'true' : undefined} className={`group ${top}`}>{label}<ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden="true" /></NavigationMenu.Trigger>
      <NavigationMenu.Content className="absolute inset-x-0 top-full border-b bg-card shadow-lift duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-6">{children}</div>
      </NavigationMenu.Content>
    </NavigationMenu.Item>
  )
}

const ToAll = ({ to, children }: { to: string; children: ReactNode }) => (
  <NavigationMenu.Link asChild><Link to={to} className="group inline-flex min-h-11 items-center gap-2 justify-self-start font-bold text-brand underline-offset-4 hover:underline">{children}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link></NavigationMenu.Link>
)

function Group({ title, links, across }: { title?: string; links: { to: string; label: string; icon?: LucideIcon }[]; across?: boolean }) {
  return (
    <div>
      {title && <p className="text-sm text-muted-foreground">{title}</p>}
      <ul className={across ? 'grid grid-cols-4 gap-2' : ''}>
        {links.map(({ to, label, icon: Icon }) => (
          <li key={to}><NavigationMenu.Link asChild><Link to={to} className={`flex min-h-11 items-center gap-3 font-semibold wrap-anywhere hover:text-brand ${across ? 'rounded-md border px-4 hover:border-brand' : ''}`}>{Icon && <Icon className="size-5 shrink-0 text-brand" aria-hidden="true" />}{label}</Link></NavigationMenu.Link></li>
        ))}
      </ul>
    </div>
  )
}
