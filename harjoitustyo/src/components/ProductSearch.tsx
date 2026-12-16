import { useState } from 'react'
import { searchProducts } from '../services/productService'
import type { Product } from '../types/Product'

type Props = {
  onSelect: (product: Product) => void
}

function ProductSearch({ onSelect }: Props) {
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  async function handleSearch() {
    if (!query.trim()) return

    setLoading(true)
    setError('')
    setProducts([])
    setSearched(false)

    try {
      const results = await searchProducts(query.trim())
      setProducts(results)
      setSearched(true)
    } catch {
      setError('Tuotteiden hakeminen epäonnistui.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="product-search">
      <h2>Tuotehaku</h2>

      <p>
        Hae tuotteita englanniksi, esimerkiksi perfume,
        shoes tai watch.
      </p>

      <p className="search-note">
        Tuotteet ovat esimerkkejä DummyJSON-tuoteluettelosta.
      </p>

      <form onSubmit={event => {
        event.preventDefault()
        handleSearch()
      }}>
        <label htmlFor="search">Hae tuotetta</label>

        <input
          id="search"
          type="text"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Esim. perfume"
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? 'Haetaan...' : 'Hae'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}

      {searched && (
        <p role="status">
          {products.length === 0
            ? 'Tuotteita ei löytynyt.'
            : `Hakutuloksia: ${products.length}`}
        </p>
      )}

      <div className="product-results">
        {products.map(product => (
          <article className="product-card" key={product.id}>
            <img
              src={product.thumbnail}
              alt={product.title}
              loading="lazy"
            />

            <h3>{product.title}</h3>

            <p>{product.description}</p>

            <button
              type="button"
              onClick={() => onSelect(product)}
            >
              Valitse tuote
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}

export default ProductSearch