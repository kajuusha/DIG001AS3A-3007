import { useState } from 'react'
import { login } from '../services/authService'

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    setError('')
    setLoading(true)

    try {
      await login(email, password)
    } catch {
      setError('Virheellinen sähköposti tai salasana.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={event => {
      event.preventDefault()
      handleLogin()
    }}>
      <h2>Kirjaudu sisään</h2>

      {error && <p role="alert">{error}</p>}

      <label htmlFor="email">Sähköposti</label>

      <input
        id="email"
        type="email"
        value={email}
        onChange={event => setEmail(event.target.value)}
        autoComplete="email"
        required
      />

      <label htmlFor="password">Salasana</label>

      <input
        id="password"
        type="password"
        value={password}
        onChange={event => setPassword(event.target.value)}
        autoComplete="current-password"
        required
      />

      <button type="submit" disabled={loading}>
        {loading ? 'Kirjaudutaan...' : 'Kirjaudu sisään'}
      </button>
    </form>
  )
}

export default LoginForm