import { useState, type FormEvent } from 'react'
import { login } from '../api'
import { openExternal } from '../telegram'
import type { SessionView } from '../types'

const OFFICIAL_LOGIN = 'https://pocketoption.com/en/login/'

export function LoginScreen({ onSuccess }: { onSuccess: (session: SessionView) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [code, setCode] = useState<string | null>(null)
  const [loginUrl, setLoginUrl] = useState(OFFICIAL_LOGIN)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setPending(true)
    setCode(null)
    try {
      const result = await login(email, password)
      setPassword('')
      if (result.ok) {
        onSuccess(result.session)
        return
      }
      setCode(result.code)
      setLoginUrl(result.loginUrl)
    } catch {
      setPassword('')
      setCode('unreachable')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="screen login">
      <h1 className="login-heading">Вход в Pocket Option</h1>
      <p className="login-note">
        Пароль уходит на ваш сервер и сразу передаётся на официальную страницу входа Pocket Option.
        Сервер его не сохраняет.
      </p>
      <form onSubmit={submit}>
        <input
          className="login-field login-email"
          type="email"
          name="email"
          autoComplete="username"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <input
          className="login-field login-password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Пароль"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <button className="login-submit" type="submit" disabled={pending}>
          {pending ? '...' : 'Войти'}
        </button>
      </form>
      {code === 'captcha_required' ? (
        <p className="login-error">
          Pocket Option требует капчу на своём сайте. Сервер не обходит её.
        </p>
      ) : null}
      {code === 'rejected' ? <p className="login-error">Pocket Option не принял вход.</p> : null}
      {code === 'unreachable' ? <p className="login-error">Сервер или Pocket Option недоступны.</p> : null}
      {code === 'invalid_input' ? <p className="login-error">Введите email и пароль.</p> : null}
      <button className="login-official" type="button" onClick={() => openExternal(loginUrl)}>
        Открыть вход Pocket Option
      </button>
    </section>
  )
}
