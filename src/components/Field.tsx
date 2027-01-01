import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'

type Words = { label: string; hint?: ReactNode; error?: string }

/** An input with its label, and an optional hint and error that screen readers read with it. */
export function Field({ label, hint, error, ...props }: Words & ComponentProps<'input'>) {
  const id = useId()
  return <Labelled {...{ id, label, hint, error }}><Input id={id} {...describe(id, hint, error)} {...props} /></Labelled>
}

/** The same, for longer text. */
export function LongField({ label, hint, error, ...props }: Words & ComponentProps<'textarea'>) {
  const id = useId()
  return <Labelled {...{ id, label, hint, error }}><Textarea id={id} {...describe(id, hint, error)} {...props} /></Labelled>
}

/** The same, for choosing one of a few options. */
export function SelectField({ label, hint, error, ...props }: Words & ComponentProps<'select'>) {
  const id = useId()
  return <Labelled {...{ id, label, hint, error }}><NativeSelect id={id} {...describe(id, hint, error)} {...props} /></Labelled>
}

const describe = (id: string, hint?: ReactNode, error?: string) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
})

function Labelled({ id, label, hint, error, children }: Words & { id: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p id={`${id}-error`} className="text-destructive">{error}</p>}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}
