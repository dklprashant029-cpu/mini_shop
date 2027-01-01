import { History, Search, Tag } from 'lucide-react'
import { useId, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { useSaved } from '@/features/saved/saved'
import { thumb } from '../details'
import { search, shopUrl, wordsOf } from '../filters'
import { useProducts } from '../products'
import { categories } from '../shop-data'
import { PriceTag } from './PriceTag'

/** Suggests products and categories while typing. The arrow keys move through them and Enter opens one. */
export function SearchBox({ className = '' }: { className?: string }) {
  const { products } = useProducts()
  const { pathname } = useLocation()
  const [query] = useSearchParams()
  const { searches, searched: remember, clearSearches } = useSaved()
  const go = useNavigate()
  const id = useId()
  /* On the Shop page the box shows what was searched for; elsewhere it starts empty */
  const searched = pathname === '/shop' ? query.get('q') ?? '' : ''
  const [was, setWas] = useState(searched)
  const [text, setText] = useState(searched)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(-1)
  if (was !== searched) { setWas(searched); setText(searched) }

  const words = wordsOf(text)
  const { near, found: all } = search(products, text)
  const found = words.length === 0 ? [] : [...all].sort((a, b) => b.score - a.score)
  const brands = words.length === 0 ? [] : [...new Set(products.map((p) => p.brand))].filter((b) => b && words.every((w) => wordsOf(b).some((x) => x.startsWith(w)))).slice(0, 3)
  const kinds = words.length === 0 ? [] : categories.filter((c) => products.some((p) => p.category === c.id) && words.every((w) => c.label.toLowerCase().includes(w)))
  /* Before anything is typed: the last searches on this device */
  const past = words.length === 0 && text.trim() === '' ? searches : []
  const options: { to: string; show: ReactNode }[] = [
    ...past.map((q) => ({ to: shopUrl({ q }), show: <><History className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">{q}</span></> })),
    ...kinds.map((c) => ({ to: shopUrl({ category: [c.id] }), show: <><c.icon className="size-5 shrink-0 text-brand" aria-hidden="true" /><span>All in <strong>{c.label}</strong></span></> })),
    ...brands.map((b) => ({ to: shopUrl({ brand: [b] }), show: <><Tag className="size-5 shrink-0 text-brand" aria-hidden="true" /><span className="min-w-0 wrap-anywhere">Brand: <strong>{b}</strong></span></> })),
    ...found.slice(0, 5).map(({ p }) => ({
      to: `/product/${p.id}`,
      show: <>
        <img src={thumb(p.image_path)} alt="" width={48} height={36} className="aspect-4/3 w-12 shrink-0 rounded-md bg-muted object-cover" />
        <span className="min-w-0 grow wrap-anywhere"><Marked text={p.name} words={words} /></span><span className="text-sm"><PriceTag paisa={p.price_paisa} /></span>
      </>,
    })),
    ...(found.length > 5 ? [{ to: shopUrl({ q: text.trim() }), show: <span className="font-semibold text-brand">See all {found.length} results</span> }] : []),
  ]
  const showing = open && (words.length > 0 || past.length > 0)

  const visit = (to: string) => { setOpen(false); setAt(-1); go(to) }
  const submit = (e: FormEvent) => { e.preventDefault(); if (text.trim() && !(showing && options[at])) remember(text.trim().slice(0, 80)); visit(showing && options[at] ? options[at].to : shopUrl({ q: text.trim() })) }
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && showing) { e.preventDefault(); setOpen(false); setAt(-1) }
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || options.length === 0) return
    e.preventDefault()
    setOpen(true)
    /* -1 is the box itself, between the last suggestion and the first */
    const n = options.length + 1
    setAt((i) => (i + 1 + (e.key === 'ArrowDown' ? 1 : n - 1)) % n - 1)
  }

  return (
    <form role="search" onSubmit={submit} className={`relative z-30 ${className}`} onBlur={() => { setOpen(false); setAt(-1) }}>
      <Search className="pointer-events-none absolute left-3 mt-3 size-5 text-muted-foreground" aria-hidden="true" />
      <input
        type="search" name="q" value={text} maxLength={80} autoComplete="off" enterKeyHint="search" placeholder="Search products" aria-label="Search products"
        role="combobox" aria-expanded={showing && options.length > 0} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={showing && at >= 0 ? `${id}-${at}` : undefined}
        className="h-11 w-full min-w-0 rounded-md border border-input bg-card pr-3 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(-1) }} onFocus={() => setOpen(true)} onKeyDown={keys}
      />
      <p role="status" className="sr-only">{showing && (options.length === 0 ? 'No suggestions' : `${options.length} suggestions`)}</p>
      <div className={showing ? 'absolute inset-x-0 top-full mt-2 overflow-hidden rounded-lg border bg-card shadow-lift lg:right-0 lg:left-auto lg:w-96' : 'hidden'}>
        {near && <p className="px-3 pt-3 text-sm text-muted-foreground">Nothing is called “{text.trim()}”. Did you mean one of these?</p>}
        <div id={`${id}-list`} role="listbox" aria-label="Suggestions">
          {options.map(({ to, show }, i) => (
            /* Keeping the pointer from taking the focus stops the list closing before the click arrives */
            <div key={to} id={`${id}-${i}`} role="option" aria-selected={i === at} className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted aria-selected:bg-muted aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-brand"
              onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => visit(to)}>{show}</div>
          ))}
        </div>
        {past.length > 0 && <button type="button" className="min-h-11 w-full border-t px-3 text-left text-sm font-semibold text-brand hover:bg-muted" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={clearSearches}>Clear recent searches</button>}
        {options.length === 0 && <p className="p-4 text-muted-foreground">No products match “{text.trim()}”.</p>}
      </div>
    </form>
  )
}

/** The name with the letters that were typed made bold. */
function Marked({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return text
  /* Words hold only letters and digits, so they are safe inside a pattern. Every second part is a match */
  return text.split(new RegExp(`(${[...words].sort((a, b) => b.length - a.length).join('|')})`, 'gi')).map((part, i) => (i % 2 ? <mark key={i} className="bg-transparent font-bold text-brand">{part}</mark> : part))
}
