import { chromium } from 'playwright-core'

const LOGIN_URL = 'https://pocketoption.com/en/login/'
const DEFAULT_SIZE = { width: 390, height: 844 }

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

function pageSize(source) {
  const width = Math.round(Number(source?.width))
  const height = Math.round(Number(source?.height))
  return {
    width: width >= 320 && width <= 1400 ? width : DEFAULT_SIZE.width,
    height: height >= 480 && height <= 2000 ? height : DEFAULT_SIZE.height,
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

async function loadLogin(session, desk) {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      await enqueue(desk, async () => {
        await desk.page.goto(LOGIN_URL, { waitUntil: 'commit', timeout: 12000 })
        remember(session, desk)
      })
      if (desk.url.includes('pocketoption.com') || desk.url.includes('po.trade')) return
    } catch (error) {
      console.error('browser open failed', error instanceof Error ? error.message.split('\n')[0] : '')
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }
}

export async function openDesk(session, requested) {
  const size = pageSize(requested)
  const existing = desks.get(session.id)
  if (existing) {
    if (existing.width !== size.width || existing.height !== size.height) {
      existing.width = size.width
      existing.height = size.height
      await enqueue(existing, () => existing.page.setViewportSize(size))
    }
    if (!existing.url.includes('pocketoption.com') && !existing.url.includes('po.trade') && !existing.opening) {
      existing.opening = loadLogin(session, existing).finally(() => {
        existing.opening = null
      })
    }
    return snapshot(existing)
  }

  let browser
  try {
    browser = await launchBrowser()
  } catch {
    throw new Error('browser_unavailable')
  }

  const context = await browser.newContext({ viewport: size })
  const page = await context.newPage()
  const desk = {
    context,
    page,
    queue: Promise.resolve(),
    url: 'about:blank',
    authenticated: false,
    width: size.width,
    height: size.height,
    opening: null,
  }
  desks.set(session.id, desk)
  desk.opening = loadLogin(session, desk).finally(() => {
    desk.opening = null
  })
  return snapshot(desk)
}

export async function capture(session) {
  const desk = desks.get(session.id)
  if (!desk) throw new Error('browser_closed')
  return enqueue(desk, async () => {
    remember(session, desk)
    const image = await desk.page.screenshot({ type: 'jpeg', quality: 55 })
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
      await page.mouse.click(clamp(body.x, desk.width), clamp(body.y, desk.height))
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
      if (key) await page.keyboard.press(key)
    } else if (type === 'type') {
      const text = typeof body.text === 'string' ? body.text.slice(0, 64) : ''
      if (text) await page.keyboard.type(text)
    }
    remember(session, desk)
    return snapshot(desk)
  })
}

export async function closeDesk(sessionId) {
  const desk = desks.get(sessionId)
  if (!desk) return
  desks.delete(sessionId)
  await desk.context.close().catch(() => {})
}
