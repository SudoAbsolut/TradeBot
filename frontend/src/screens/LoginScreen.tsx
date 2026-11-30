import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { browserFrame, browserInput, loadSession, openBrowser } from '../api'
import type { SessionView } from '../types'

function phoneSize(node: HTMLElement | null) {
  const rect = node?.getBoundingClientRect()
  const measuredWidth = Math.round(rect?.width || 0)
  const measuredHeight = Math.round(rect?.height || 0)
  const dpr = window.devicePixelRatio || 1
  return {
    width: measuredWidth >= 240 ? measuredWidth : Math.round(window.innerWidth),
    height: measuredHeight >= 240 ? measuredHeight : Math.round(window.innerHeight),
    dpr: Math.min(3, Math.max(1, Math.round(dpr * 100) / 100)),
  }
}

export function LoginScreen({ onSuccess }: { onSuccess: (session: SessionView) => void }) {
  const [frameUrl, setFrameUrl] = useState<string | null>(null)
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight })
  const onSuccessRef = useRef(onSuccess)
  const frameUrlRef = useRef<string | null>(null)
  const keysRef = useRef<HTMLInputElement>(null)
  const screenRef = useRef<HTMLElement>(null)
  const done = useRef(false)
  const drag = useRef<{ x: number; y: number; py: number; moved: boolean } | null>(null)
  onSuccessRef.current = onSuccess

  useEffect(() => {
    let stop = false
    let timer = 0
    let resizeTimer = 0
    let last = { width: 0, height: 0, dpr: 0 }

    function unchanged(view: { width: number; height: number; dpr: number }) {
      return Math.abs(view.width - last.width) < 16 && Math.abs(view.height - last.height) < 16 && view.dpr === last.dpr
    }

    async function tick() {
      if (stop || done.current) return
      try {
        const frame = await browserFrame()
        if (stop || done.current) return
        if (frameUrlRef.current) URL.revokeObjectURL(frameUrlRef.current)
        const next = URL.createObjectURL(frame.blob)
        frameUrlRef.current = next
        setFrameUrl(next)
        setSize({ width: frame.width, height: frame.height })
        if (frame.authenticated) {
          done.current = true
          window.clearInterval(timer)
          const session = await loadSession()
          if (!stop) onSuccessRef.current(session)
        }
      } catch {
        const view = phoneSize(screenRef.current)
        await openBrowser(view.width, view.height, view.dpr).catch(() => undefined)
      }
    }

    async function connect() {
      while (!stop && !done.current) {
        const view = phoneSize(screenRef.current)
        last = view
        try {
          await openBrowser(view.width, view.height, view.dpr)
          if (stop) return
          await tick()
          timer = window.setInterval(() => void tick(), 600)
          return
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 800))
        }
      }
    }

    function onResize() {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        const view = phoneSize(screenRef.current)
        if (unchanged(view)) return
        last = view
        void openBrowser(view.width, view.height, view.dpr).catch(() => undefined)
      }, 200)
    }

    void connect()
    window.addEventListener('resize', onResize)
    window.visualViewport?.addEventListener('resize', onResize)
    return () => {
      stop = true
      window.clearInterval(timer)
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      window.visualViewport?.removeEventListener('resize', onResize)
      if (frameUrlRef.current) URL.revokeObjectURL(frameUrlRef.current)
    }
  }, [])

  function point(event: PointerEvent<HTMLImageElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const scale = Math.min(rect.width / size.width, rect.height / size.height)
    const drawnW = size.width * scale
    const offsetX = rect.left + (rect.width - drawnW) / 2
    const offsetY = rect.top
    return {
      x: (event.clientX - offsetX) / scale,
      y: (event.clientY - offsetY) / scale,
    }
  }

  function onTyped(event: FormEvent<HTMLInputElement>) {
    const value = event.currentTarget.value
    event.currentTarget.value = ''
    if (value) void browserInput({ type: 'type', text: value })
  }

  return (
    <section className="login-screen" ref={screenRef}>
      {frameUrl ? (
        <img
          className="login-view"
          src={frameUrl}
          alt=""
          draggable={false}
          onPointerDown={(event) => {
            if (event.pointerType === 'mouse' && event.button !== 0) return
            event.preventDefault()
            keysRef.current?.focus({ preventScroll: true })
            const origin = point(event)
            drag.current = { x: origin.x, y: origin.y, py: event.clientY, moved: false }
            event.currentTarget.setPointerCapture(event.pointerId)
          }}
          onPointerMove={(event) => {
            const current = drag.current
            if (!current) return
            const next = point(event)
            if (Math.hypot(next.x - current.x, next.y - current.y) > 14) current.moved = true
            if (!current.moved) return
            const delta = current.py - event.clientY
            current.py = event.clientY
            if (Math.abs(delta) > 1) void browserInput({ type: 'wheel', deltaY: delta })
          }}
          onPointerUp={() => {
            const current = drag.current
            drag.current = null
            keysRef.current?.focus({ preventScroll: true })
            if (!current || current.moved) return
            void browserInput({ type: 'click', x: current.x, y: current.y })
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
        />
      ) : null}
      <input
        ref={keysRef}
        className="login-keys"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        inputMode="text"
        onInput={onTyped}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === 'Backspace' || event.key === 'Tab') {
            event.preventDefault()
            void browserInput({ type: 'key', key: event.key })
          }
        }}
      />
    </section>
  )
}
