import { ArrowRight } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'

/** A part of the home page: a heading, perhaps a link to see more, and its content. */
export function Section({ title, more, children }: { title: string; more?: { to: string; label: string }; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="mt-12 border-t pt-6 lg:mt-20 lg:pt-8">
      <div className="reveal flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={id} className="text-2xl lg:text-4xl">{title}</h2>
        {more && <Link to={more.to} className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand underline-offset-4 hover:underline">{more.label}<ArrowRight className="size-4" aria-hidden="true" /></Link>}
      </div>
      <div className="reveal mt-4">{children}</div>
    </section>
  )
}
