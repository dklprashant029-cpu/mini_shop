import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Field, LongField } from '@/components/Field'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Waiting } from '@/features/admin/admin'
import { useAuth } from '@/features/auth/auth'
import { useProducts } from '@/features/catalog/products'
import { shopName } from '@/features/catalog/shop-data'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { ShopStatus } from './ShopStatus'
import { useWaiting, WaitingCount } from './waiting'
import { fetchMyShop, parseMobile, saveShop, ShopError, type Shop } from './shops'

/** Where a signed-in person asks to open a shop, and sees how it is going. */
export function SellPage() {
  const { user } = useAuth()
  const id = user?.id ?? ''
  const { data: shop, loading, failed, retry } = useLoaded(id, () => fetchMyShop(id))
  const heading = useRef<HTMLHeadingElement>(null)
  const { reload } = useProducts()
  /* So the shop's public page knows it is open, or has changed, without a refresh */
  useEffect(() => { if (shop?.status === 'approved') reload() }, [shop?.id, shop?.status, shop?.version])
  const title = shop ? 'Your shop' : 'Open your shop'
  useTitle(title)
  return (
    <div className="mx-auto max-w-xl">
      <h1 ref={heading} tabIndex={-1} className="text-2xl leading-tight outline-none lg:text-4xl">{title}</h1>
      <div className="mt-6 grid gap-6">
        {loading || failed ? <Waiting what="your shop" failed={failed} retry={retry} /> : (
          <>
            {shop ? <Progress shop={shop} /> : <p>Sell your own products on {shopName}. Tell us about your shop, and we’ll check it before it opens.</p>}
            {/* The form is replaced after saving, so keyboard users continue from the top */}
            {shop?.status !== 'suspended' && <ShopForm key={shop?.version} shop={shop ?? null} onSaved={() => { heading.current?.focus(); retry() }} />}
          </>
        )}
      </div>
    </div>
  )
}

const news: Record<Shop['status'], ReactNode> = {
  pending: 'We’re checking your shop. Come back to this page to see the answer. You can still change the details below.',
  approved: 'Your shop is open. Customers can buy the products you add.',
  refused: 'We couldn’t approve your shop yet. Change the details below and send it again.',
  suspended: 'Your shop is closed for now.',
}

function Progress({ shop }: { shop: Shop }) {
  const { shop: waiting } = useWaiting()
  return (
    <Card className="grid justify-items-start gap-2 p-4 md:p-6">
      <h2 className="text-2xl wrap-anywhere">{shop.name}</h2>
      <ShopStatus status={shop.status} />
      <p>{news[shop.status]}</p>
      {shop.status === 'approved' && (
        <div className="flex flex-wrap gap-2">
          <Button asChild><Link to="/sell/products">My products</Link></Button>
          <Button asChild variant="outline"><Link to="/sell/orders">Shop orders <WaitingCount count={waiting} /></Link></Button>
          <Button asChild variant="outline"><Link to={`/shops/${shop.id}`}>See your shop page</Link></Button>
        </div>
      )}
      {shop.status === 'suspended' && <Button asChild variant="outline"><Link to="/sell/orders">Shop orders <WaitingCount count={waiting} /></Link></Button>}
      {shop.reason && <p className="whitespace-pre-line wrap-anywhere"><strong>Reason:</strong> {shop.reason}</p>}
    </Card>
  )
}

type Problems = { name?: string; description?: string; phone?: string }

function ShopForm({ shop, onSaved }: { shop: Shop | null; onSaved: () => void }) {
  const [problems, setProblems] = useState<Problems>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  const locked = shop?.status === 'approved'

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const name = text('name').replace(/\s+/g, ' ')
    const description = text('description').replace(/\r\n/g, '\n')
    const phone = parseMobile(text('phone'))

    const found: Problems = {}
    if (name.length < 3) found.name = 'Write a name with at least 3 letters.'
    else if (name.includes('@')) found.name = 'A shop name can’t contain @.'
    if (!description) found.description = 'Say in a few words what you sell.'
    if (!phone) found.phone = 'Write a Nepali mobile number: 10 digits starting with 97 or 98.'
    setProblems(found)
    setFailure('')
    const first = (['name', 'description', 'phone'] as const).find((k) => found[k])
    if (first) {
      const field = form.elements.namedItem(first)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    setBusy(true)
    try {
      await saveShop({ name, description, phone: phone! })
      toast(locked ? 'Shop details saved' : 'Your shop was sent for approval')
      onSaved()
    } catch (error) {
      if (!(error instanceof ShopError)) console.warn(error)
      setFailure(error instanceof ShopError ? error.message : 'Something went wrong. Please try again.')
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <Field label="Shop name" name="name" autoComplete="off" maxLength={40} readOnly={locked} defaultValue={shop?.name} error={problems.name}
        hint={locked ? 'An approved shop keeps its name.' : 'Customers will see this. It can’t be changed once your shop is approved.'} />
      <LongField label="What you sell" name="description" hint="Customers will see this on your shop page." rows={4} maxLength={500} defaultValue={shop?.description} error={problems.description} />
      <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" defaultValue={shop?.phone} error={problems.phone} hint="Only for us, to contact you about your shop. Customers won’t see it." />
      {failure && <p role="alert" className="text-destructive">{failure}</p>}
      <Button type="submit" className="md:justify-self-start md:px-8" aria-disabled={busy}>
        {busy ? 'Saving…' : !shop ? 'Send for approval' : shop.status === 'refused' ? 'Send again' : 'Save changes'}
      </Button>
    </form>
  )
}
