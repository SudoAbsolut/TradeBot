import { chromium } from 'playwright-core'

const LOGIN_URL = 'https://pocketoption.com/en/login/'
const DEFAULT_SIZE = { width: 390, height: 844, dpr: 2 }
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

const desks = new Map()
let browserPromise = null

function launchBrowser() {
  if (!browserPromise) {
    browserPromise = chromium
      .launch({
        executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
        headless: process.env.HEADLESS !== '0',
        args: ['--no-sandbox', '--disable-dev-shm-usage'],
      })
      .catch((error) => {
        browserPromise = null
        throw error
      })
  }
  return browserPromise
}

function enqueue(desk, task) {
  const run = desk.queue.then(task, task)
  desk.queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

function publicUrl(value) {
  try {
    const url = new URL(value)
    if (!url.hostname) return ''
    return `${url.origin}${url.pathname}`
  } catch {
    return ''
  }
}

function loggedIn(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }
  const host = url.hostname.toLowerCase()
  if (!host.endsWith('pocketoption.com') && !host.endsWith('po.trade')) return false
  if (/login|register|captcha|sign/i.test(url.pathname)) return false
  return /cabinet|trading|platform|dashboard|account/i.test(url.pathname)
}

function clampDim(value, min, max, fallback) {
  const number = Math.round(Number(value))
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, number))
}

function pageSize(source) {
  const dpr = Number(source?.dpr)
  const snapped = !Number.isFinite(dpr) ? DEFAULT_SIZE.dpr : dpr < 1.5 ? 1 : dpr < 2.5 ? 2 : 3
  return {
    width: clampDim(source?.width, 240, 1400, DEFAULT_SIZE.width),
    height: clampDim(source?.height, 240, 2200, DEFAULT_SIZE.height),
    dpr: snapped,
  }
}

function onSite(value) {
  try {
    const host = new URL(value).hostname.toLowerCase()
    return host.endsWith('pocketoption.com') || host.endsWith('po.trade')
  } catch {
    return false
  }
}

function snapshot(desk) {
  return {
    url: publicUrl(desk.url),
    authenticated: desk.authenticated,
    width: desk.width,
    height: desk.height,
  }
}

function remember(session, desk) {
  const url = desk.page.url()
  desk.url = url
  const authenticated = loggedIn(url)
  desk.authenticated = authenticated
  session.authenticated = authenticated
}

function ensureLogin(session, desk) {
  if (desk.closed || desk.opening || onSite(desk.url)) return
  desk.opening = loadLogin(session, desk).finally(() => {
    desk.opening = null
  })
}

async function loadLogin(session, desk) {
  let waitMs = 600
  while (!desk.closed) {
    try {
      await enqueue(desk, async () => {
        if (desk.closed) return
        try {
          await desk.page.goto(LOGIN_URL, { waitUntil: 'commit', timeout: 15000 })
        } catch (error) {
          console.error('browser open failed', error instanceof Error ? error.message.split('\n')[0] : '')
        }
        remember(session, desk)
        if (!onSite(desk.url)) return
        await desk.page
          .waitForSelector('input', { timeout: 8000 })
          .catch(() => {})
        remember(session, desk)
      })
      if (onSite(desk.url)) return
    } catch (error) {
      console.error('browser open failed', error instanceof Error ? error.message.split('\n')[0] : '')
    }
    if (desk.closed || Date.now() - desk.seen > 20000) return
    await new Promise((resolve) => setTimeout(resolve, waitMs))
    waitMs = Math.min(waitMs + 400, 3000)
  }
}

export async function openDesk(session, requested) {
  const size = pageSize(requested)
  const existing = desks.get(session.id)
  if (existing && !existing.closed) {
    existing.seen = Date.now()
    const sizeChanged = existing.width !== size.width || existing.height !== size.height
    const dprChanged = existing.dpr !== size.dpr
    if (sizeChanged && !dprChanged) {
      existing.width = size.width
      existing.height = size.height
      await enqueue(existing, () => existing.page.setViewportSize({ width: size.width, height: size.height }))
    }
    if (dprChanged && !existing.authenticated) {
      await closeDesk(session.id)
    } else {
      ensureLogin(session, existing)
      return snapshot(existing)
    }
  }

  let browser
  try {
    browser = await launchBrowser()
  } catch {
    throw new Error('browser_unavailable')
  }

  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.dpr,
    isMobile: true,
    hasTouch: true,
    userAgent: MOBILE_UA,
  })
  const page = await context.newPage()
  const desk = {
    context,
    page,
    queue: Promise.resolve(),
    url: 'about:blank',
    authenticated: false,
    width: size.width,
    height: size.height,
    dpr: size.dpr,
    opening: null,
    closed: false,
    seen: Date.now(),
  }
  desks.set(session.id, desk)
  ensureLogin(session, desk)
  return snapshot(desk)
}

export async function capture(session) {
  const desk = desks.get(session.id)
  if (!desk || desk.closed) throw new Error('browser_closed')
  desk.seen = Date.now()
  let current = ''
  try {
    current = desk.page.url()
  } catch {
    current = ''
  }
  if (!onSite(current)) {
    ensureLogin(session, desk)
    throw new Error('browser_loading')
  }
  return enqueue(desk, async () => {
    remember(session, desk)
    if (!onSite(desk.url)) {
      ensureLogin(session, desk)
      throw new Error('browser_loading')
    }
    await Promise.race([
      desk.page.evaluate(() => document.fonts?.ready).catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ])
    const image = await desk.page.screenshot({ type: 'jpeg', quality: 82, animations: 'disabled', caret: 'initial' })
    return { image, ...snapshot(desk) }
  })
}

function clamp(value, max) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.min(max, Math.max(0, number))
}

function clampRange(value, limit) {
  const number = Number(value)
  if (!Number.isFinite(number)) return 0
  return Math.min(limit, Math.max(-limit, number))
}

const NAMED_KEYS = new Set([
  'Enter',
  'Backspace',
  'Tab',
  'Escape',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Delete',
  'Home',
  'End',
])

export async function applyInput(session, body) {
  const desk = desks.get(session.id)
  if (!desk) throw new Error('browser_closed')
  const type = body && typeof body.type === 'string' ? body.type : ''
  return enqueue(desk, async () => {
    const page = desk.page
    if (type === 'click') {
      const x = clamp(body.x, desk.width)
      const y = clamp(body.y, desk.height)
      await page.bringToFront()
      await page.mouse.click(x, y, { delay: 40 })
    } else if (type === 'move') {
      await page.mouse.move(clamp(body.x, desk.width), clamp(body.y, desk.height))
    } else if (type === 'down') {
      await page.mouse.move(clamp(body.x, desk.width), clamp(body.y, desk.height))
      await page.mouse.down()
    } else if (type === 'up') {
      await page.mouse.up()
    } else if (type === 'wheel') {
      await page.mouse.wheel(0, clampRange(body.deltaY, 800))
    } else if (type === 'key') {
      const key = typeof body.key === 'string' && NAMED_KEYS.has(body.key) ? body.key : ''
      if (key) {
        await page.bringToFront()
        await page.keyboard.press(key)
      }
    } else if (type === 'type') {
      const text = typeof body.text === 'string' ? body.text.slice(0, 64) : ''
      if (text) {
        await page.bringToFront()
        await page.keyboard.type(text)
      }
    }
    remember(session, desk)
    return snapshot(desk)
  })
}

export async function closeDesk(sessionId) {
  const desk = desks.get(sessionId)
  if (!desk) return
  desk.closed = true
  desks.delete(sessionId)
  await desk.context.close().catch(() => {})
}
