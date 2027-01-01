import { useEffect } from 'react'
import { shopName } from '@/features/catalog/shop-data'

const set = (selector: string, value: string) => document.head.querySelector(selector)?.setAttribute(selector === 'link[rel=canonical]' ? 'href' : 'content', value)
const about = document.head.querySelector('meta[name=description]')?.getAttribute('content') ?? ''

/** The tab's title, and what search engines and shared links show. Filters don't count as pages of their own. */
export function useTitle(page?: string, description = about) {
  useEffect(() => {
    document.title = page ? `${page} | ${shopName}` : shopName
    const short = description.replace(/\s+/g, ' ').trim().slice(0, 160) || about
    for (const name of ['meta[name=description]', 'meta[property="og:description"]']) set(name, short)
    set('meta[property="og:title"]', document.title)
    set('link[rel=canonical]', location.origin + location.pathname)
  }, [page, description])
}
