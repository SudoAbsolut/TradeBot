import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { applyInput, capture, closeDesk, openDesk } from './browser.mjs'

const allowedOrigins = new Set(
  [
    'http://127.0.0.1:5173',
    'http://localhost:5173',
    'http://127.0.0.1:4173',
    'http://localhost:4173',
    'https://sudoabsolut.github.io',
    ...(process.env.ALLOWED_ORIGINS || '').split(','),
  ]
    .map((origin) => origin.trim())
    .filter(Boolean),
)

const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '0.0.0.0'

const emptyStrategy = { min: '', max: '', percent: '', recovery: '' }
const sessions = new Map()

function createSession() {
  const session = {
    id: randomUUID(),
    authenticated: false,
    email: null,
    trading: false,
    strategy: { ...emptyStrategy },
  }
  sessions.set(session.id, session)
  return session
}

function publicView(session) {
  return {
    authenticated: session.authenticated,
    email: session.authenticated ? session.email : null,
    accountLabel: null,
    balance: null,
    change: null,
    trading: session.trading,
    trades: [],
    history: [],
    strategy: session.strategy,
  }
}

function bearer(req) {
  const header = req.headers.authorization || ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match ? sessions.get(match[1]) : undefined
}

function send(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > 8192) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('invalid json'))
      }
    })
    req.on('error', reject)
  })
}

function strategyFrom(body) {
  const source = body && typeof body === 'object' ? body : {}
  return {
    min: typeof source.min === 'string' ? source.min.slice(0, 32) : '',
    max: typeof source.max === 'string' ? source.max.slice(0, 32) : '',
    percent: typeof source.percent === 'string' ? source.percent.slice(0, 32) : '',
    recovery: typeof source.recovery === 'string' ? source.recovery.slice(0, 32) : '',
  }
}

const server = createServer(async (req, res) => {
  const origin = req.headers.origin
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS')
  res.setHeader(
    'Access-Control-Expose-Headers',
    'X-Browser-Url, X-Authenticated, X-Browser-Width, X-Browser-Height',
  )

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const url = new URL(req.url || '/', 'http://127.0.0.1')
  const path = url.pathname

  try {
    if (req.method === 'GET' && path === '/api/health') {
      send(res, 200, { ok: true })
      return
    }

    if (req.method === 'POST' && path === '/api/session') {
      const session = createSession()
      send(res, 200, { token: session.id, ...publicView(session) })
      return
    }

    if (req.method === 'GET' && path === '/api/session') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      send(res, 200, publicView(session))
      return
    }

    if (req.method === 'POST' && path === '/api/browser/open') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      const view = await openDesk(session, await readBody(req))
      send(res, 200, view)
      return
    }

    if (req.method === 'GET' && path === '/api/browser/frame') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      const frame = await capture(session)
      res.setHeader('X-Browser-Url', frame.url)
      res.setHeader('X-Authenticated', frame.authenticated ? '1' : '0')
      res.setHeader('X-Browser-Width', String(frame.width))
      res.setHeader('X-Browser-Height', String(frame.height))
      res.setHeader('Cache-Control', 'no-store')
      res.writeHead(200, { 'Content-Type': 'image/jpeg' })
      res.end(frame.image)
      return
    }

    if (req.method === 'POST' && path === '/api/browser/input') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      const view = await applyInput(session, await readBody(req))
      send(res, 200, view)
      return
    }

    if (req.method === 'POST' && path === '/api/auth/logout') {
      const session = bearer(req)
      if (session) {
        sessions.delete(session.id)
        await closeDesk(session.id)
      }
      send(res, 200, { ok: true })
      return
    }

    if (req.method === 'POST' && path === '/api/trading') {
      const session = bearer(req)
      if (!session?.authenticated) {
        send(res, 401, { error: 'login_required' })
        return
      }
      const body = await readBody(req)
      session.trading = Boolean(body.enabled)
      send(res, 200, publicView(session))
      return
    }

    if (req.method === 'GET' && path === '/api/strategy') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      send(res, 200, session.strategy)
      return
    }

    if (req.method === 'PUT' && path === '/api/strategy') {
      const session = bearer(req)
      if (!session) {
        send(res, 401, { error: 'no_session' })
        return
      }
      session.strategy = strategyFrom(await readBody(req))
      send(res, 200, session.strategy)
      return
    }

    send(res, 404, { error: 'not_found' })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'invalid json' || message === 'body too large') {
      send(res, 400, { error: message })
      return
    }
    if (message === 'browser_closed' || message === 'browser_unavailable' || message === 'browser_loading') {
      send(res, message === 'browser_closed' ? 409 : 503, { error: message })
      return
    }
    send(res, 500, { error: 'server_error' })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`TradeBot server listening on http://${HOST}:${PORT}`)
})
