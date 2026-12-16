import { useState, useEffect } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import type { User } from 'firebase/auth'

import { auth } from './firebase'
import { OWNER_UID } from './config'
import { logout } from './services/authService'

import LoginForm from './components/LoginForm'
import ProductSearch from './components/ProductSearch'
import ShareList from './components/ShareList'
import PublicWishlist from './components/PublicWishlist'

import type { Wish } from './types/Wish'
import type { Product } from './types/Product'

import {
  subscribeToWishes,
  saveWish,
  removeWish
} from './services/firestoreService'

import {
  getShared,
  publishList,
  unpublishList
} from './services/sharedListService'

import './App.css'

function App() {
  const sharedPage = new URLSearchParams(
    window.location.search
  ).get('share') === 'true'

  if (sharedPage) {
    return <PublicWishlist />
  }

  return <PrivateWishlist />
}

function PrivateWishlist() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [wishes, setWishes] = useState<Wish[]>([])
  const [wishesReady, setWishesReady] = useState(false)
  const [shared, setShared] = useState(false)
  const [shareReady, setShareReady] = useState(false)

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [url, setUrl] = useState('')
  const [image, setImage] = useState('')

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    return onAuthStateChanged(auth, currentUser => {
      setUser(currentUser)
      setWishes([])
      setWishesReady(false)
      setShared(false)
      setShareReady(false)
      setShowForm(false)
      setName('')
      setPrice('')
      setDescription('')
      setUrl('')
      setImage('')
      setError('')
      setLoading(false)
    })
  }, [])

  useEffect(() => {
    if (!user || user.uid !== OWNER_UID) return

    let active = true

    const unsubscribe = subscribeToWishes(
      user.uid,
      data => {
        if (active) {
          setWishes(data)
          setWishesReady(true)
        }
      },
      () => {
        if (active) {
          setError('Toivelistan lataaminen epäonnistui.')
          setWishesReady(false)
        }
      }
    )

    getShared()
      .then(value => {
        if (active) {
          setShared(value)
          setShareReady(true)
        }
      })
      .catch(() => {
        if (active) {
          setError('Jakotietojen lataaminen epäonnistui.')
        }
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [user])

  function resetForm() {
    setName('')
    setPrice('')
    setDescription('')
    setUrl('')
    setImage('')
    setShowForm(false)
  }

  function openForm() {
    resetForm()
    setShowForm(true)
    setError('')
  }

  function selectProduct(product: Product) {
    if (!user) {
      window.location.hash = 'kirjautuminen'
      return
    }

    if (user.uid !== OWNER_UID || saving) return

    setName(product.title)
    setDescription(product.description)
    setImage(product.thumbnail)
    setPrice('')
    setUrl('')
    setShowForm(true)
    setError('')

    window.location.hash = 'toivelista'
  }

  async function addWish() {
    if (
      !user ||
      user.uid !== OWNER_UID ||
      !name.trim() ||
      saving ||
      !wishesReady
    ) return

    setSaving(true)
    setError('')

    try {
      await saveWish(user.uid, {
        name: name.trim(),
        price: price === '' ? null : Number(price),
        description: description.trim(),
        url: url.trim(),
        image
      })

      resetForm()
    } catch {
      setError('Toiveen tallentaminen epäonnistui.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteWish(id: string) {
    if (!user || user.uid !== OWNER_UID || saving) return

    setSaving(true)
    setError('')

    try {
      await removeWish(user.uid, id)
    } catch {
      setError('Toiveen poistaminen epäonnistui.')
    } finally {
      setSaving(false)
    }
  }

  async function handlePublish() {
    if (
      !user ||
      user.uid !== OWNER_UID ||
      saving ||
      !shareReady
    ) return

    setSaving(true)
    setError('')

    try {
      await publishList()
      setShared(true)
    } catch {
      setError('Toivelistan jakaminen epäonnistui.')
    } finally {
      setSaving(false)
    }
  }

  async function handleUnpublish() {
    if (
      !user ||
      user.uid !== OWNER_UID ||
      saving ||
      !shareReady
    ) return

    setSaving(true)
    setError('')

    try {
      await unpublishList()
      setShared(false)
    } catch {
      setError('Jakamisen lopettaminen epäonnistui.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p>Ladataan...</p>
  }

  return (
    <>
      <header>
        <h1>Wishlist</h1>

        <nav aria-label="Päävalikko">
          <a href="#etusivu">Etusivu</a>
          <a href="#toivelista">Oma toivelista</a>

          {user ? (
            <button
              type="button"
              className="nav-button"
              disabled={saving}
              onClick={() => logout()}
            >
              Kirjaudu ulos
            </button>
          ) : (
            <a href="#kirjautuminen">Kirjaudu sisään</a>
          )}
        </nav>
      </header>

      <main>
        <section id="etusivu">
          <h2>Kaikki toiveesi yhdessä paikassa</h2>

          <p>
            Luo oma toivelistasi, lisää suosikkituotteesi
            ja jaa lista ystävillesi.
          </p>

          <ProductSearch onSelect={selectProduct} />
        </section>

        <section id="toivelista" className="wishlist">
          <h2>Oma toivelista</h2>

          {error && <p role="alert">{error}</p>}

          {!user ? (
            <p>
              <a href="#kirjautuminen">Kirjaudu sisään</a>
              {' '}luodaksesi oman toivelistasi.
            </p>
          ) : user.uid !== OWNER_UID ? (
            <p>Sinulla ei ole käyttöoikeutta toivelistaan.</p>
          ) : (
            <>
              <div className="list-actions">
                <button
                  type="button"
                  onClick={openForm}
                  disabled={saving || !wishesReady}
                >
                  Lisää toive
                </button>

                <ShareList
                  shared={shared}
                  onPublish={handlePublish}
                  onUnpublish={handleUnpublish}
                  disabled={saving || !shareReady}
                />
              </div>

              {showForm && (
                <form onSubmit={event => {
                  event.preventDefault()
                  addWish()
                }}>
                  <h3>Lisää toive</h3>

                  {image && (
                    <img
                      src={image}
                      alt={name}
                      className="selected-image"
                    />
                  )}

                  <label htmlFor="name">
                    Tuotteen nimi *
                  </label>

                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    required
                    disabled={saving}
                  />

                  <label htmlFor="price">Hinta (€)</label>

                  <input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={price}
                    onChange={event => setPrice(event.target.value)}
                    disabled={saving}
                  />

                  <label htmlFor="description">Kuvaus</label>

                  <textarea
                    id="description"
                    value={description}
                    onChange={event => setDescription(event.target.value)}
                    disabled={saving}
                  />

                  <label htmlFor="url">Tuotelinkki</label>

                  <input
                    id="url"
                    type="url"
                    value={url}
                    onChange={event => setUrl(event.target.value)}
                    pattern="https?://.+"
                    placeholder="https://..."
                    disabled={saving}
                  />

                  <button
                    type="submit"
                    disabled={saving || !wishesReady}
                  >
                    {saving ? 'Tallennetaan...' : 'Tallenna'}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={resetForm}
                    disabled={saving}
                  >
                    Peruuta
                  </button>
                </form>
              )}

              {!wishesReady ? (
                <p>Ladataan toivelistaa...</p>
              ) : wishes.length === 0 ? (
                <p>Toivelistasi on tyhjä.</p>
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

                        <div className="wish-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => deleteWish(wish.id)}
                            disabled={saving}
                          >
                            Poista
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        {!user && (
          <section id="kirjautuminen">
            <LoginForm />
          </section>
        )}
      </main>

      <footer>
        Wishlist | Harjoitustyö 2026
      </footer>
    </>
  )
}

export default App