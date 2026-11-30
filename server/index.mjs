import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'

const PORT = Number(process.env.PORT || 8787)
const HOST = process.env.HOST || '0.0.0.0'
const LOGIN_URL = 'https://pocketoption.com/en/login/'
const USER_AGENT = 'TradeBot/1.0'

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

const emptyStrategy = { min: '', max: '', percent: '', recovery: '' }
const sessions = new Map()

function createSession() {
  const session = {
    id: randomUUID(),
    authenticated: false,
    email: null,
    trading: false,
    strategy: { ...emptyStrategy },
    pocketCookies: null,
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

function cookieHeader(response) {
  const list =
    typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : []
  return list
    .map((line) => line.split(';', 1)[0])
    .filter(Boolean)
    .join('; ')
}

function mergeCookies(first, second) {
  const jar = new Map()
  for (const source of [first, second]) {
    for (const part of source.split(';').map((item) => item.trim()).filter(Boolean)) {
      const name = part.split('=', 1)[0]
      if (name) jar.set(name, part)
    }
  }
  return [...jar.values()].join('; ')
}

function errorParagraph(html) {
  const match = /class="message message-error[\s\S]*?<p>([^<]+)<\/p>/i.exec(html)
  return match ? match[1].trim() : ''
}

async function loginAtPocketOption(email, password) {
  const page = await fetch(LOGIN_URL, {
    redirect: 'manual',
    headers: { Accept: 'text/html', 'User-Agent': USER_AGENT },
  })
  const html = await page.text()
  const registerPage = /name="register_page" value="([^"]*)"/i.exec(html)?.[1] ?? ''
  const cookies = cookieHeader(page)
  const form = new URLSearchParams({
    submitLogin: '1',
    email,
    password,
    remember: '1',
  })
  if (registerPage) form.set('register_page', registerPage)

  const posted = await fetch(LOGIN_URL, {
    method: 'POST',
    redirect: 'manual',
    headers: {
      Accept: 'text/html',
      'Content-Type': 'application/x-www-form-urlencoded',
      Origin: 'https://pocketoption.com',
      Referer: LOGIN_URL,
      'User-Agent': USER_AGENT,
      ...(cookies ? { Cookie: cookies } : {}),
    },
    body: form,
  })
  const location = posted.headers.get('location') || ''
  if (posted.status >= 300 && posted.status < 400 && location && !/\/login/i.test(location)) {
    return { ok: true, cookies: mergeCookies(cookies, cookieHeader(posted)) }
  }

  const body = await posted.text()
  const message = errorParagraph(body)
  if (/captcha/i.test(message) || /captcha token not found/i.test(body)) {
    return { ok: false, code: 'captcha_required' }
  }
  return { ok: false, code: 'rejected', message: message || 'Pocket Option did not accept the sign-in.' }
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

    if (req.method === 'POST' && path === '/api/auth/login') {
      const body = await readBody(req)
      const email = typeof body.email === 'string' ? body.email.trim() : ''
      const password = typeof body.password === 'string' ? body.password : ''
      if (!email.includes('@') || password.length === 0) {
        send(res, 400, { ok: false, code: 'invalid_input' })
        return
      }

      let result
      try {
        result = await loginAtPocketOption(email, password)
      } catch {
        send(res, 502, {
          ok: false,
          code: 'unreachable',
          loginUrl: LOGIN_URL,
        })
        return
      }

      if (!result.ok) {
        send(res, result.code === 'captcha_required' ? 409 : 401, {
          ok: false,
          code: result.code,
          loginUrl: LOGIN_URL,
        })
        return
      }

      const session = bearer(req) ?? createSession()
      session.authenticated = true
      session.email = email
      session.pocketCookies = result.cookies || null
      send(res, 200, { ok: true, token: session.id, ...publicView(session) })
      return
    }

    if (req.method === 'POST' && path === '/api/auth/logout') {
      const session = bearer(req)
      if (session) sessions.delete(session.id)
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
    send(res, message === 'invalid json' || message === 'body too large' ? 400 : 500, {
      error: message === 'invalid json' || message === 'body too large' ? message : 'server_error',
    })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`TradeBot server listening on http://${HOST}:${PORT}`)
})
