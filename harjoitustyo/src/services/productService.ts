import type { Product } from '../types/Product'

export async function searchProducts(
  query: string
): Promise<Product[]> {
  const response = await fetch(
    `https://dummyjson.com/products/search?q=${encodeURIComponent(query)}`
  )

  if (!response.ok) {
    throw new Error('Tuotteiden hakeminen epäonnistui.')
  }

  const data = await response.json()

  return data.products
}