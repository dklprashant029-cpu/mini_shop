/** The products table in docs/ARCHITECTURE.md, plus image_alt to describe the picture. */
export type Product = {
  id: string
  name: string
  description: string
  price_paisa: number
  stock: number
  image_path: string
  image_alt: string
  active: boolean
}
