import { emptySession, type SessionView, type StrategySettings } from './types'

const TOKEN_KEY = 'tradebot.session'

export type BrowserFrame = {
  blob: Blob
  authenticated: boolean
  width: number
  height: number
}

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

export async function openBrowser(width: number, height: number, dpr: number): Promise<void> {
  const response = await request('/api/browser/open', {
    method: 'POST',
    body: JSON.stringify({ width, height, dpr }),
  })
  if (!response.ok) throw new Error('browser_unavailable')
}

export async function browserFrame(): Promise<BrowserFrame> {
  const response = await request('/api/browser/frame')
  if (!response.ok) throw new Error('frame_unavailable')
  return {
    blob: await response.blob(),
    authenticated: response.headers.get('X-Authenticated') === '1',
    width: Number(response.headers.get('X-Browser-Width')) || 390,
    height: Number(response.headers.get('X-Browser-Height')) || 640,
  }
}

let inputQueue = Promise.resolve()

export function browserInput(body: {
  type: string
  x?: number
  y?: number
  key?: string
  text?: string
  deltaY?: number
}): Promise<void> {
  const next = inputQueue.then(() =>
    request('/api/browser/input', { method: 'POST', body: JSON.stringify(body) }).then(() => undefined),
  )
  inputQueue = next.then(
    () => undefined,
    () => undefined,
  )
  return next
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
