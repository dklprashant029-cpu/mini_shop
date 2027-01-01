import { Cable, Headphones, Laptop, Monitor, Smartphone, TabletSmartphone, Watch, type LucideIcon } from 'lucide-react'

/*
 * The products are in Supabase (Table Editor, products); supabase/schema.sql added the first three.
 * They are DUMMY DATA for now. When the details are final, set isSample to false to remove the notice from every page.
 */
export const isSample = true
export const shopName = 'HimalayaTech Hub'
/** Shown beside the buy button. Empty until the owner gives the real rule: it is a promise to customers */
export const returnPolicy = ''

/* The ids are saved with each product and used in addresses, so change only the labels */
type Kind = { id: string; label: string; icon: LucideIcon }
export const categories: Kind[] = [
  { id: 'audio', label: 'Audio', icon: Headphones },
  { id: 'charging', label: 'Charging', icon: Cable },
  { id: 'laptop', label: 'Laptop gear', icon: Laptop },
  { id: 'wearables', label: 'Wearables', icon: Watch },
]
export const devices: Kind[] = [
  { id: 'iphone', label: 'iPhone', icon: Smartphone },
  { id: 'android', label: 'Android phone', icon: TabletSmartphone },
  { id: 'mac', label: 'MacBook', icon: Laptop },
  { id: 'windows', label: 'Windows laptop', icon: Monitor },
]
export const labelOf = (list: Kind[], id: string) => list.find((k) => k.id === id)?.label ?? ''
