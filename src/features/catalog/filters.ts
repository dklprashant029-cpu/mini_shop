import type { Rating } from '@/features/reviews/reviews'
import { isDeal, specOf, specsOf } from './details'
import { categories, devices, labelOf } from './shop-data'
import type { Product } from './types'

/*
 * What the shopper chose on the Shop page. The address holds all of it, so a filtered page can be
 * shared, bookmarked and refreshed. Anyone can type an address, so unknown values are dropped.
 */

export const sorts = {
  suggested: 'Suggested',
  'price-low': 'Price: low to high',
  'price-high': 'Price: high to low',
  newest: 'Newest',
  rating: 'Highest rated',
} as const
export type Sort = keyof typeof sorts

export type Filters = {
  q: string
  category: string[]
  brand: string[]
  device: string[]
  /** Whole rupees */
  min: number | null
  max: number | null
  stock: boolean
  stars: boolean
  /** Only products whose price has come down */
  deal: boolean
  /** Specifications, each as "Name: value" */
  spec: string[]
  sort: Sort
  list: boolean
}

export const noFilters: Filters = { q: '', category: [], brand: [], device: [], min: null, max: null, stock: false, stars: false, deal: false, spec: [], sort: 'suggested', list: false }

const rupees = (text: string | null) => (text && /^\d{1,7}$/.test(text) ? Number(text) : null)

export function readFilters(query: URLSearchParams): Filters {
  const known = (name: string, list: { id: string }[]) => list.map((k) => k.id).filter((id) => query.getAll(name).includes(id))
  const sort = query.get('sort') ?? ''
  return {
    q: (query.get('q') ?? '').trim().slice(0, 80),
    category: known('category', categories),
    brand: [...new Set(query.getAll('brand').filter(Boolean))].slice(0, 20),
    device: known('device', devices),
    min: rupees(query.get('min')),
    max: rupees(query.get('max')),
    stock: query.get('stock') === '1',
    stars: query.get('rating') === '4',
    deal: query.get('deal') === '1',
    spec: [...new Set(query.getAll('spec').filter((s) => /^[^:]+: ./.test(s) && s.length <= 200))].slice(0, 20),
    sort: Object.hasOwn(sorts, sort) ? sort as Sort : 'suggested',
    list: query.get('view') === 'list',
  }
}

/** The address of the Shop page with these choices. */
export function shopUrl(some: Partial<Filters>) {
  const f = { ...noFilters, ...some }
  const query = new URLSearchParams()
  if (f.q) query.set('q', f.q)
  for (const name of ['category', 'brand', 'device'] as const) for (const id of f[name]) query.append(name, id)
  if (f.min !== null) query.set('min', String(f.min))
  if (f.max !== null) query.set('max', String(f.max))
  if (f.stock) query.set('stock', '1')
  if (f.stars) query.set('rating', '4')
  if (f.deal) query.set('deal', '1')
  for (const s of f.spec) query.append('spec', s)
  if (f.sort !== 'suggested') query.set('sort', f.sort)
  if (f.list) query.set('view', 'list')
  return query.size ? `/shop?${query}` : '/shop'
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const wordsOf = (text: string) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** 0 if a word is missing; higher when the words are in the name. */
export function matches(p: Product, words: string[]) {
  const name = plain(p.name)
  const rest = plain([p.brand, p.description, labelOf(categories, p.category), ...p.works_with.map((id) => labelOf(devices, id)), p.variant_name, p.specs].join(' '))
  let score = 1
  for (const word of words) {
    if (name.includes(word)) score += wordsOf(p.name).some((w) => w.startsWith(word)) ? 3 : 2
    else if (!rest.includes(word)) return 0
  }
  return score
}

/** How many letters to change, add, leave out or swap to get from one word to the other. Stops counting past `most`. */
function apart(a: string, b: string, most: number) {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let before: number[] = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1)
    }
    before = last
    last = row
  }
  return last[b.length]
}

/** The same as matches, forgiving one wrong letter in a word of four or more, and two in a long one. */
function nearly(p: Product, words: string[]) {
  const own = wordsOf([p.name, p.brand, labelOf(categories, p.category), ...p.works_with.map((id) => labelOf(devices, id))].join(' '))
  let score = 1
  for (const word of words) {
    if (matches(p, [word])) { score += 3; continue }
    const most = word.length < 4 ? 0 : word.length < 7 ? 1 : 2
    /* The start of a longer word counts too, because people search while typing */
    const best = Math.min(...own.map((w) => Math.min(apart(word, w, most), w.length > word.length ? apart(word, w.slice(0, word.length), most) : most + 1)))
    if (best > most) return 0
    score += 3 - best
  }
  return score
}

/** The products that fit the words, best first. Only when none do, `near` is true and these are the closest ones. */
export function search(products: Product[], text: string) {
  const words = wordsOf(text)
  const by = (score: typeof matches) => products.map((p) => ({ p, score: score(p, words) })).filter((x) => x.score > 0)
  const exact = by(matches)
  if (exact.length > 0 || words.length === 0) return { near: false, found: exact }
  const close = by(nearly)
  return { near: close.length > 0, found: close }
}

const split = (spec: string) => { const at = spec.indexOf(': '); return { name: spec.slice(0, at), value: spec.slice(at + 2) } }
/** One value of each chosen specification is enough, but every chosen specification must fit. */
const fitsSpecs = (p: Product, chosen: string[]) => {
  const wanted = chosen.map(split)
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  return wanted.every(({ name }) => wanted.some((s) => same(s.name, name) && same(specOf(p, name), s.value)))
}

/** Specifications worth filtering by: ones that at least two products have, with different values. */
export function specChoices(products: Product[]) {
  const found = new Map<string, { name: string; values: Map<string, string>; count: number }>()
  for (const p of products) for (const [name, value] of specsOf(p)) {
    const at = found.get(name.toLowerCase()) ?? { name, values: new Map(), count: 0 }
    at.count++
    if (!at.values.has(value.toLowerCase())) at.values.set(value.toLowerCase(), value)
    found.set(name.toLowerCase(), at)
  }
  return [...found.values()].filter((s) => s.count > 1 && s.values.size > 1 && s.values.size <= 12)
    .map((s) => ({ name: s.name, values: [...s.values.values()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) }))
}

type Ratings = Record<string, Rating> | undefined

/** `ratings` is missing while they load or if they can't be, and then nothing is hidden for its rating. */
export function applyFilters(products: Product[], f: Filters, ratings: Ratings) {
  const star = (p: Product) => ratings?.[p.id]?.average ?? 0
  const found = search(products, f.q).found
    .filter(({ p }) => (!f.category.length || f.category.includes(p.category))
      && (!f.brand.length || f.brand.includes(p.brand))
      && (!f.device.length || f.device.some((d) => p.works_with.includes(d)))
      && (f.min === null || p.price_paisa >= f.min * 100)
      && (f.max === null || p.price_paisa <= f.max * 100)
      && (!f.stock || p.stock > 0)
      && (!f.deal || isDeal(p))
      && (!f.spec.length || fitsSpecs(p, f.spec))
      && (!f.stars || !ratings || star(p) >= 4))
  const order: Record<Sort, (a: typeof found[0], b: typeof found[0]) => number> = {
    suggested: (a, b) => b.score - a.score || Number(b.p.stock > 0) - Number(a.p.stock > 0),
    'price-low': (a, b) => a.p.price_paisa - b.p.price_paisa,
    'price-high': (a, b) => b.p.price_paisa - a.p.price_paisa,
    newest: (a, b) => b.p.created_at.localeCompare(a.p.created_at),
    rating: (a, b) => star(b.p) - star(a.p) || (ratings?.[b.p.id]?.total ?? 0) - (ratings?.[a.p.id]?.total ?? 0),
  }
  /* The products arrive in name order, which settles ties */
  return found.sort(order[f.sort]).map(({ p }) => p)
}

/** The choices that hide products, each with the filters left when it is removed. */
export function chosen(f: Filters) {
  const without = (name: 'category' | 'brand' | 'device' | 'spec', id: string) => ({ ...f, [name]: f[name].filter((x) => x !== id) })
  return [
    ...(f.q ? [{ label: `“${f.q}”`, rest: { ...f, q: '' } }] : []),
    ...f.category.map((id) => ({ label: labelOf(categories, id), rest: without('category', id) })),
    ...f.device.map((id) => ({ label: `Works with ${labelOf(devices, id)}`, rest: without('device', id) })),
    ...f.brand.map((id) => ({ label: id, rest: without('brand', id) })),
    ...(f.min !== null ? [{ label: `From NPR ${f.min.toLocaleString('en-IN')}`, rest: { ...f, min: null } }] : []),
    ...(f.max !== null ? [{ label: `Up to NPR ${f.max.toLocaleString('en-IN')}`, rest: { ...f, max: null } }] : []),
    ...(f.stock ? [{ label: 'In stock', rest: { ...f, stock: false } }] : []),
    ...f.spec.map((id) => ({ label: id, rest: without('spec', id) })),
    ...(f.deal ? [{ label: 'Price drops', rest: { ...f, deal: false } }] : []),
    ...(f.stars ? [{ label: '4 stars and up', rest: { ...f, stars: false } }] : []),
  ]
}
