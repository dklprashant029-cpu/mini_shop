import { ArrowLeft } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { NotFoundPage } from '@/NotFoundPage'
import { Field, LongField, SelectField } from '@/components/Field'
import { Tick } from '@/components/Tick'
import { Button } from '@/components/ui/button'
import { photoUrl, useProducts } from '@/features/catalog/products'
import { categories, devices } from '@/features/catalog/shop-data'
import { specsOf } from '@/features/catalog/details'
import type { Product } from '@/features/catalog/types'
import { parseNpr } from '@/lib/money'
import { useLoaded } from '@/lib/use-loaded'
import { useTitle } from '@/lib/use-title'
import { adminArea, fetchOne, SaveError, saveProduct, Waiting, type Area } from './admin'
import { MorePhotos, stored, type Extra } from './components/MorePhotos'
import { photoTypes, preparePhoto } from './photo'

/** The largest whole number the database column holds. */
const largest = 2147483647

/** Adds a product at /admin/new, and edits one at /admin/product/:id. Sellers have the same under /sell. */
export function ProductFormPage({ area = adminArea }: { area?: Area }) {
  const { id } = useParams()
  const { data: product, loading, failed, retry } = useLoaded(id ?? 'new', async () => (id ? fetchOne(id, area.shop) : null))
  if (loading || failed) return <Waiting what="the product" failed={failed} retry={retry} />
  if (id && !product) return <NotFoundPage />
  return <ProductForm key={id ?? 'new'} product={product ?? null} area={area} />
}

type Problems = { name?: string; price?: string; was?: string; specs?: string; variant?: string; stock?: string; photo?: string; alt?: string }

function ProductForm({ product, area }: { product: Product | null; area: Area }) {
  const { reload } = useProducts()
  const navigate = useNavigate()
  const open = useRef(true)
  const picked = useRef(0)
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [extras, setExtras] = useState<Extra[]>(() => (product?.more_photos ?? []).map(stored))
  const [preparingMore, setPreparingMore] = useState(false)
  const [problems, setProblems] = useState<Problems>({})
  const [failure, setFailure] = useState('')
  const [busy, setBusy] = useState(false)
  useTitle(product ? `Edit ${product.name}` : 'Add a product')

  useEffect(() => { open.current = true; return () => { open.current = false } }, [])
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    const turn = ++picked.current /* a newer choice wins, however long this one takes */
    setPhoto(null)
    setProblems((p) => ({ ...p, photo: undefined }))
    setPreparing(!!file)
    if (!file) return
    try {
      const blob = await preparePhoto(file)
      if (turn === picked.current && open.current) setPhoto({ blob, url: URL.createObjectURL(blob) })
    } catch (error) {
      if (turn !== picked.current) return
      input.value = '' /* so the old photo is clearly still the one in use */
      setProblems((p) => ({ ...p, photo: (error as Error).message }))
    }
    if (turn === picked.current) setPreparing(false)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy || preparing || preparingMore) return
    const form = e.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name)).trim()
    const price = parseNpr(text('price'))
    const stock = /^\d+$/.test(text('stock')) ? Number(text('stock')) : null

    const found: Problems = {}
    if (!text('name')) found.name = 'Give the product a name.'
    if (price === null) found.price = 'Write the price in rupees, for example 1299 or 1299.50.'
    else if (price < 1) found.price = 'The price must be more than zero.'
    else if (price > largest) found.price = 'That price is too high.'
    const was = text('was') ? parseNpr(text('was')) : null
    if (text('was') && was === null) found.was = 'Write the old price in rupees, or leave it empty.'
    else if (was !== null && was > largest) found.was = 'That price is too high.'
    else if (was !== null && price !== null && was <= price) found.was = 'The old price must be higher than the price now. Otherwise leave it empty.'
    const specs = text('specs').replace(/\r\n/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean)
    const odd = specs.find((l) => specsOf({ specs: l }).length === 0)
    if (odd) found.specs = `Write a name, a colon and a value on each line. This line doesn’t fit: “${odd}”.`
    if (!text('group') !== !text('variant')) found.variant = 'Fill in both boxes, or leave both empty.'
    if (stock === null) found.stock = 'Write a whole number, 0 or more.'
    else if (stock > largest) found.stock = 'That number is too high.'
    if (!photo && !product) found.photo = problems.photo ?? 'Choose a photo of the product.'
    if (!text('alt')) found.alt = 'Describe the photo in a few words.'
    setProblems(found)
    setFailure('')
    const first = (['photo', 'alt', 'name', 'price', 'was', 'stock', 'specs', 'variant'] as const).find((k) => found[k])
    if (first) {
      const field = form.elements.namedItem(first)
      if (field instanceof HTMLElement) field.focus()
      return
    }

    setBusy(true)
    try {
      await saveProduct(product, {
        name: text('name'),
        /* Forms send line breaks as \r\n; the database holds \n */
        description: text('description').replace(/\r\n/g, '\n'),
        price_paisa: price!, stock: stock!, was_paisa: was,
        warranty: text('warranty'), specs: specs.join('\n'),
        variant_group: text('group'), variant_name: text('variant'),
        image_alt: text('alt'),
        active: data.has('active'),
        category: text('category'),
        brand: text('brand'),
        works_with: devices.map((d) => d.id).filter((id) => data.getAll('works_with').includes(id)),
      }, photo?.blob ?? null, extras.map((x) => ('path' in x ? x.path : x.blob)), area.shop)
      reload()
      toast(`${text('name')} saved`)
      if (open.current) navigate(area.list)
    } catch (error) {
      if (!(error instanceof SaveError)) console.warn(error)
      setFailure(error instanceof SaveError ? error.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  const picture = photo?.url ?? (product && photoUrl(product.image_path))
  return (
    <div className="mx-auto max-w-xl">
      <Link to={area.list} className="inline-flex min-h-11 items-center gap-2 text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />{area.title}
      </Link>
      <h1 className="mt-2 text-2xl leading-tight wrap-anywhere lg:text-4xl">{product ? `Edit ${product.name}` : 'Add a product'}</h1>
      <form onSubmit={submit} noValidate className="mt-6 grid gap-6">
        <div className="grid gap-4">
          {picture && <img src={picture} alt={photo ? 'The photo you chose' : 'The photo in use now'} width={400} height={300} className="aspect-4/3 w-full max-w-xs rounded-lg border object-cover" />}
          <Field label={product ? 'Change the photo' : 'Photo'} name="photo" type="file" accept={photoTypes.join(',')} className="h-auto py-2" onChange={choose} error={problems.photo}
            hint="JPG, PNG or WebP. The shop shows the middle of it, a little wider than it is tall." />
          {preparing && <p role="status">Preparing the photo…</p>}
        </div>
        <Field label="What the photo shows" name="alt" maxLength={300} defaultValue={product?.image_alt} error={problems.alt} hint="Read aloud to people who can’t see it, for example “White earbuds in an open case”." />
        <MorePhotos photos={extras} onChange={setExtras} onBusy={setPreparingMore} />
        <Field label="Name" name="name" autoComplete="off" maxLength={120} defaultValue={product?.name} error={problems.name} />
        <LongField label="Description" name="description" rows={4} maxLength={5000} defaultValue={product?.description} />
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Field label="Price (NPR)" name="price" inputMode="decimal" autoComplete="off" defaultValue={product ? (product.price_paisa / 100).toFixed(2) : undefined} error={problems.price} />
          <Field label="Number in stock" name="stock" inputMode="numeric" autoComplete="off" defaultValue={product?.stock} error={problems.stock} hint="0 shows as sold out." />
          <Field label="Price before (optional)" name="was" inputMode="decimal" autoComplete="off" defaultValue={product?.was_paisa ? (product.was_paisa / 100).toFixed(2) : undefined} error={problems.was} hint="Shown crossed out. Only a price you really charged." />
        </div>
        <div className="grid items-start gap-6 md:grid-cols-2">
          <SelectField label="Category" name="category" defaultValue={product?.category ?? ''}>
            <option value="">None</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </SelectField>
          <Field label="Brand (optional)" name="brand" autoComplete="off" maxLength={60} defaultValue={product?.brand} />
        </div>
        <LongField label="Specifications (optional)" name="specs" rows={5} maxLength={3000} defaultValue={product?.specs} error={problems.specs} hint="One on each line, for example “Battery: 5,000 mAh”. Use the same names for similar products, so customers can compare and filter them. Only what you’re sure of." />
        <Field label="Warranty (optional)" name="warranty" autoComplete="off" maxLength={200} defaultValue={product?.warranty} hint="For example “1 year from the maker”. Customers will hold you to it." />
        <fieldset className="min-w-0">
          <legend>Choices, such as colours or sizes (optional)</legend>
          <div className="mt-2 grid items-start gap-6 md:grid-cols-2">
            <Field label="Group" name="group" autoComplete="off" maxLength={60} defaultValue={product?.variant_group} hint="The same words on each of them, for example “Mouse colour”." />
            <Field label="This one is" name="variant" autoComplete="off" maxLength={40} defaultValue={product?.variant_name} error={problems.variant} hint="For example “Red”. Add each choice as its own product, with its own price and stock." />
          </div>
        </fieldset>
        <fieldset className="min-w-0">
          <legend>Works with</legend>
          <div className="grid md:grid-cols-2">
            {devices.map((d) => <Tick key={d.id} name="works_with" value={d.id} defaultChecked={product?.works_with.includes(d.id)}>{d.label}</Tick>)}
          </div>
          <p className="text-sm text-muted-foreground">Customers can filter by these, so tick only what you’re sure of.</p>
        </fieldset>
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="size-6 shrink-0 accent-brand" />
          <span>Show in the shop <span className="block text-sm text-muted-foreground">Untick to hide it. You can bring it back any time.</span></span>
        </label>
        {failure && <p role="alert" className="text-destructive">{failure}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="grow md:grow-0 md:px-8" aria-disabled={busy || preparing || preparingMore}>{busy ? 'Saving…' : 'Save'}</Button>
          <Button asChild variant="outline"><Link to={area.list}>Cancel</Link></Button>
        </div>
      </form>
    </div>
  )
}
