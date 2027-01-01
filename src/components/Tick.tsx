import type { ComponentProps, ReactNode } from 'react'

/** A checkbox whose whole row can be tapped. */
export function Tick({ children, ...props }: { children: ReactNode } & ComponentProps<'input'>) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" className="size-5 shrink-0 accent-brand" {...props} />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </label>
  )
}
