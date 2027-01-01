import { ChevronDown, type LucideIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Link } from 'react-router'

/** A button in the category bar that opens a list of links. Arrow keys move through it. */
export function Menu({ label, links, className }: { label: string; links: { to: string; label: string; icon?: LucideIcon }[]; className?: string }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={`group gap-1 ${className ?? ''}`}>
        {label}<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={4} className="z-50 max-h-96 min-w-56 overflow-y-auto rounded-lg border bg-card p-2 text-foreground shadow-lift duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:slide-in-from-top-2">
          {links.map(({ to, label: words, icon: Icon }) => (
            <DropdownMenu.Item key={to} asChild>
              <Link to={to} className="flex min-h-11 items-center gap-3 rounded-md px-3 font-semibold outline-none data-highlighted:bg-muted data-highlighted:text-brand">{Icon && <Icon className="size-5 text-brand" aria-hidden="true" />}{words}</Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
