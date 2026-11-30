import { emptySession, type SessionView, type StrategySettings } from './types'

const TOKEN_KEY = 'tradebot.session'

export type LoginResult =
  | { ok: true; session: SessionView }
  | { ok: false; code: string; loginUrl: string }

let apiBasePromise: Promise<string> | null = null
let token = sessionStorage.getItem(TOKEN_KEY)

function apiBase(): Promise<string> {
  if (!apiBasePromise) {
    apiBasePromise = fetch('./config.json?v=2')
      .then((response) => response.json())
      .then((config: { apiBase?: string }) => (config.apiBase || '').replace(/\/$/, ''))
      .catch(() => 'http://127.0.0.1:8787')
  }
  return apiBasePromise
}

function remember(next: string | null) {
  token = next
  if (next) sessionStorage.setItem(TOKEN_KEY, next)
  else sessionStorage.removeItem(TOKEN_KEY)
}

async function request(path: string, init: RequestInit = {}) {
  const base = await apiBase()
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  return fetch(`${base}${path}`, { ...init, headers })
}

export async function loadSession(): Promise<SessionView> {
  if (token) {
    const current = await request('/api/session')
    if (current.ok) return current.json()
    remember(null)
  }
  const created = await request('/api/session', { method: 'POST' })
  if (!created.ok) return emptySession
  const body = (await created.json()) as SessionView & { token: string }
  remember(body.token)
  return body
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const response = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  const body = (await response.json()) as SessionView & {
    ok?: boolean
    token?: string
    code?: string
    loginUrl?: string
  }
  if (response.ok && body.token) {
    remember(body.token)
    return { ok: true, session: body }
  }
  return {
    ok: false,
    code: body.code || 'rejected',
    loginUrl: body.loginUrl || 'https://pocketoption.com/en/login/',
  }
}

export async function logout(): Promise<void> {
  await request('/api/auth/logout', { method: 'POST' })
  remember(null)
}

export async function setTrading(enabled: boolean): Promise<SessionView> {
  const response = await request('/api/trading', {
    method: 'POST',
    body: JSON.stringify({ enabled }),
  })
  if (response.status === 401) {
    const error = new Error('login_required')
    throw error
  }
  if (!response.ok) throw new Error('trading_failed')
  return response.json()
}

export async function loadStrategy(): Promise<StrategySettings> {
  const response = await request('/api/strategy')
  if (!response.ok) return emptySession.strategy
  return response.json()
}

export async function saveStrategy(settings: StrategySettings): Promise<void> {
  await request('/api/strategy', {
    method: 'PUT',
    body: JSON.stringify(settings),
  })
}
