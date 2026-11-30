import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type WheelEvent } from 'react'
import { browserFrame, browserInput, loadSession, openBrowser } from '../api'
import type { SessionView } from '../types'

export function LoginScreen({ onSuccess }: { onSuccess: (session: SessionView) => void }) {
  const [frameUrl, setFrameUrl] = useState<string | null>(null)
  const [status, setStatus] = useState('Открываем страницу Pocket Option…')
  const [size, setSize] = useState({ width: 390, height: 640 })
  const onSuccessRef = useRef(onSuccess)
  const frameUrlRef = useRef<string | null>(null)
  const done = useRef(false)
  onSuccessRef.current = onSuccess

  useEffect(() => {
    let stop = false
    let timer = 0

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
        setStatus('')
        if (frame.authenticated) {
          done.current = true
          window.clearInterval(timer)
          const session = await loadSession()
          if (!stop) onSuccessRef.current(session)
        }
      } catch {
        if (!stop) setStatus('Браузер сервера недоступен.')
      }
    }

    openBrowser()
      .then(() => {
        if (stop) return
        void tick()
        timer = window.setInterval(() => void tick(), 800)
      })
      .catch(() => {
        if (!stop) setStatus('Браузер сервера недоступен.')
      })

    return () => {
      stop = true
      window.clearInterval(timer)
      if (frameUrlRef.current) URL.revokeObjectURL(frameUrlRef.current)
    }
  }, [])

  function point(event: PointerEvent<HTMLImageElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * size.width,
      y: ((event.clientY - rect.top) / rect.height) * size.height,
    }
  }

  function onWheel(event: WheelEvent<HTMLImageElement>) {
    event.preventDefault()
    void browserInput({ type: 'wheel', deltaY: event.deltaY })
  }

  function onTyped(event: FormEvent<HTMLInputElement>) {
    const value = event.currentTarget.value
    event.currentTarget.value = ''
    if (value) void browserInput({ type: 'type', text: value })
  }

  return (
    <section className="screen login">
      <h1 className="login-heading">Вход Pocket Option</h1>
      <p className="login-note">Капчу и код вводите сами. Сервер не вводит и не сохраняет пароль.</p>
      {frameUrl ? (
        <img
          className="login-view"
          src={frameUrl}
          alt="Страница входа Pocket Option"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            void browserInput({ type: 'down', ...point(event) })
          }}
          onPointerMove={(event) => {
            if (event.buttons === 0) return
            void browserInput({ type: 'move', ...point(event) })
          }}
          onPointerUp={(event) => {
            void browserInput({ type: 'up', ...point(event) })
          }}
          onWheel={onWheel}
        />
      ) : null}
      {status ? <p className="login-status">{status}</p> : null}
      <input
        className="login-keys"
        aria-label="Клавиатура"
        placeholder="Клавиатура"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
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
