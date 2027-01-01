import { useEffect, useRef, useState } from 'react'
import { Field } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { photoUrl } from '@/features/catalog/products'
import { photoTypes, preparePhoto } from '../photo'

export const MOST = 4

/** A photo already stored, by its path, or a new one that is uploaded when the product is saved. */
export type Extra = { path: string; url: string } | { blob: Blob; url: string }
export const stored = (path: string): Extra => ({ path, url: photoUrl(path) })

/** Up to four photos besides the main one. They can be added several at a time. */
export function MorePhotos({ photos, onChange, onBusy }: { photos: Extra[]; onChange: (change: (was: Extra[]) => Extra[]) => void; onBusy: (busy: boolean) => void }) {
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const made = useRef<string[]>([])
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => () => made.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const add = async (input: HTMLInputElement) => {
    const files = [...(input.files ?? [])]
    if (files.length === 0 || busy) return
    const room = MOST - photos.length
    setProblem('')
    setBusy(true)
    onBusy(true)
    let trouble = files.length > room ? `Only ${MOST} more photos fit, so the last ones were left out.` : ''
    for (const file of files.slice(0, room)) {
      try {
        const blob = await preparePhoto(file)
        const url = URL.createObjectURL(blob)
        made.current.push(url)
        onChange((was) => [...was, { blob, url }])
      } catch (error) {
        trouble = `${file.name}: ${(error as Error).message}`
      }
    }
    input.value = '' /* so the same file can be chosen again after removing it */
    setProblem(trouble)
    setBusy(false)
    onBusy(false)
  }

  return (
    <div ref={box} tabIndex={-1} className="grid gap-4 outline-none">
      {photos.length > 0 && (
        <ul aria-label="More photos" className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.url} className="grid gap-2">
              <img src={p.url} alt={`Extra photo ${i + 1}`} width={200} height={150} className="aspect-4/3 w-full rounded-md border object-cover" />
              <Button type="button" variant="outline" aria-label={`Remove extra photo ${i + 1}`} onClick={() => { onChange((was) => was.filter((o) => o.url !== p.url)); setProblem(''); box.current?.focus() }}>Remove</Button>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MOST
        ? <Field label="More pictures (optional)" name="more" type="file" multiple accept={photoTypes.join(',')} className="h-auto py-2" onChange={(e) => add(e.currentTarget)} error={problem}
            hint={`Other sides, what’s in the box, or the product in use. Up to ${MOST}.`} />
        : <p className="text-sm text-muted-foreground">{problem || `That’s all ${MOST}. Remove one to add another.`}</p>}
      {busy && <p role="status">Preparing the pictures…</p>}
    </div>
  )
}
