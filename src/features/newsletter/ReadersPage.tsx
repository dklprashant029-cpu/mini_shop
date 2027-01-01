import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AskFirst } from '@/components/AskFirst'
import { Button } from '@/components/ui/button'
import { Waiting } from '@/features/admin/admin'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { fetchReaders, removeReader, type Reader } from './readers'

/** For admins: who asked for news. They send it with an email service of their own. */
export function ReadersPage() {
  const { data, failed, retry } = useLoaded('readers', fetchReaders)
  useTitle('Newsletter')
  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/admin/dashboard" className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />Dashboard</Link>
      <h1 className="mt-2 text-2xl leading-tight lg:text-4xl">Newsletter</h1>
      <div className="mt-6">
        {!data ? <Waiting what="the list" failed={failed} retry={retry} /> : data.length === 0 ? <p>Nobody has asked for news yet. The form is at the bottom of every page.</p> : (
          <div className="grid justify-items-start gap-4">
            <p>{data.length} {data.length === 1 ? 'person has' : 'people have'} asked for news. The shop doesn’t send emails itself: download the list and use your email service.</p>
            <Button onClick={() => download(data)}>Download the list</Button>
            <ul className="w-full divide-y rounded-lg border bg-card px-4">
              {data.map((r) => (
                <li key={r.email} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0 wrap-anywhere">{r.email}<br /><time dateTime={r.created_at} className="text-sm text-muted-foreground">{day(r)}</time></span>
                  <AskFirst outline button="Remove" name={`Remove ${r.email}`} title="Remove this address?" text={`${r.email} will be taken off the list. Remove it from your email service too.`} yes="Remove" no="Keep it"
                    act={() => removeReader(r.email)} onDone={() => { toast('Address removed'); document.getElementById('main')?.focus(); retry() }} />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

const day = ({ created_at }: Reader) => new Date(created_at).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Kathmandu' })

/* The database allows no commas, quotes or leading symbols in an address, so a spreadsheet can't mistake one for a formula */
function download(readers: Reader[]) {
  const url = URL.createObjectURL(new Blob([['email,date', ...readers.map((r) => `${r.email},${r.created_at.slice(0, 10)}`)].join('\n')], { type: 'text/csv' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'newsletter.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
