import type { Rating } from '@/features/reviews/reviews'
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
  sort: Sort
  list: boolean
}

export const noFilters: Filters = { q: '', category: [], brand: [], device: [], min: null, max: null, stock: false, stars: false, sort: 'suggested', list: false }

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
  if (f.sort !== 'suggested') query.set('sort', f.sort)
  if (f.list) query.set('view', 'list')
  return query.size ? `/shop?${query}` : '/shop'
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const wordsOf = (text: string) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** 0 if a word is missing; higher when the words are in the name. */
export function matches(p: Product, words: string[]) {
  const name = plain(p.name)
  const rest = plain([p.brand, p.description, labelOf(categories, p.category), ...p.works_with.map((id) => labelOf(devices, id))].join(' '))
  let score = 1
  for (const word of words) {
    if (name.includes(word)) score += wordsOf(p.name).some((w) => w.startsWith(word)) ? 3 : 2
    else if (!rest.includes(word)) return 0
  }
  return score
}

type Ratings = Record<string, Rating> | undefined

/** `ratings` is missing while they load or if they can't be, and then nothing is hidden for its rating. */
export function applyFilters(products: Product[], f: Filters, ratings: Ratings) {
  const words = wordsOf(f.q)
  const star = (p: Product) => ratings?.[p.id]?.average ?? 0
  const found = products
    .map((p) => ({ p, score: matches(p, words) }))
    .filter(({ p, score }) => score > 0
      && (!f.category.length || f.category.includes(p.category))
      && (!f.brand.length || f.brand.includes(p.brand))
      && (!f.device.length || f.device.some((d) => p.works_with.includes(d)))
      && (f.min === null || p.price_paisa >= f.min * 100)
      && (f.max === null || p.price_paisa <= f.max * 100)
      && (!f.stock || p.stock > 0)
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
  const without = (name: 'category' | 'brand' | 'device', id: string) => ({ ...f, [name]: f[name].filter((x) => x !== id) })
  return [
    ...(f.q ? [{ label: `“${f.q}”`, rest: { ...f, q: '' } }] : []),
    ...f.category.map((id) => ({ label: labelOf(categories, id), rest: without('category', id) })),
    ...f.device.map((id) => ({ label: `Works with ${labelOf(devices, id)}`, rest: without('device', id) })),
    ...f.brand.map((id) => ({ label: id, rest: without('brand', id) })),
    ...(f.min !== null ? [{ label: `From NPR ${f.min.toLocaleString('en-IN')}`, rest: { ...f, min: null } }] : []),
    ...(f.max !== null ? [{ label: `Up to NPR ${f.max.toLocaleString('en-IN')}`, rest: { ...f, max: null } }] : []),
    ...(f.stock ? [{ label: 'In stock', rest: { ...f, stock: false } }] : []),
    ...(f.stars ? [{ label: '4 stars and up', rest: { ...f, stars: false } }] : []),
  ]
}
