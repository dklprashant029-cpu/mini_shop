/** The products table in docs/ARCHITECTURE.md, plus image_alt to describe the picture. */
export type Product = {
  id: string
  name: string
  description: string
  price_paisa: number
  stock: number
  image_path: string
  image_alt: string
  /** Up to four others, stored like image_path */
  more_photos: string[]
  active: boolean
  /** An id from `categories` in shop-data.ts, or empty */
  category: string
  brand: string
  /** Ids from `devices` in shop-data.ts */
  works_with: string[]
  /** What it really cost before, or null */
  was_paisa: number | null
  warranty: string
  /** One on each line, as "Name: value". Read it with specsOf in details.ts */
  specs: string
  /** Products of one shop with the same group are choices of each other, told apart by variant_name. Both or neither */
  variant_group: string
  variant_name: string
  created_at: string
  /** The seller's shop, or null for HimalayaTech Hub's own products */
  shop_id: string | null
}

/** What everyone may know about a seller's shop */
export type Seller = { id: string; name: string; description: string }

/** Fills in the newer details, for a catalogue saved on a phone before they existed. */
export const complete = (p: Partial<Product>) => ({ category: '', brand: '', works_with: [], created_at: '', shop_id: null, more_photos: [], was_paisa: null, warranty: '', specs: '', variant_group: '', variant_name: '', ...p }) as Product
