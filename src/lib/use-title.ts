import { useEffect } from 'react'
import { shopName } from '@/features/catalog/shop-data'

export function useTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} | ${shopName}` : shopName
  }, [page])
}
