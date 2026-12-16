import { useState, useEffect } from 'react'
import { subscribeToWishes } from '../services/firestoreService'
import { OWNER_UID } from '../config'
import type { Wish } from '../types/Wish'

function PublicWishlist() {
  const [wishes, setWishes] = useState<Wish[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    return subscribeToWishes(
      OWNER_UID,
      data => {
        setWishes(data)
        setLoading(false)
      },
      () => {
        setWishes([])
        setError('Toivelista ei ole saatavilla.')
        setLoading(false)
      }
    )
  }, [])

  return (
    <>
      <header>
        <h1>Wishlist</h1>
      </header>

      <main>
        <section className="public-wishlist">
          <h2>Jaettu toivelista</h2>

          {loading ? (
            <p>Ladataan...</p>
          ) : error ? (
            <p role="alert">{error}</p>
          ) : wishes.length === 0 ? (
            <p>Toivelista on tyhjä.</p>
          ) : (
            <ul className="wish-list">
              {wishes.map(wish => (
                <li key={wish.id}>
                  {wish.image && (
                    <img
                      src={wish.image}
                      alt={wish.name}
                      className="wish-image"
                      loading="lazy"
                    />
                  )}

                  <div className="wish-info">
                    <h3>{wish.name}</h3>

                    {wish.price !== null && (
                      <p>{wish.price.toFixed(2)} €</p>
                    )}

                    {wish.description && (
                      <p>{wish.description}</p>
                    )}

                    {/^https?:\/\//i.test(wish.url) && (
                      <a
                        href={wish.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Katso tuote
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          <a href={window.location.pathname}>
            Etusivulle
          </a>
        </section>
      </main>

      <footer>
        Wishlist | Harjoitustyö 2026
      </footer>
    </>
  )
}

export default PublicWishlist