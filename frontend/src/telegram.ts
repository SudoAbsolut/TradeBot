let attached: (() => void) | null = null

export function prepareTelegram() {
  const app = window.Telegram?.WebApp
  app?.ready()
  app?.expand()
}

export function openExternal(url: string) {
  const app = window.Telegram?.WebApp
  if (app?.openLink) {
    app.openLink(url)
    return
  }
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function bindTelegramBack(enabled: boolean, onBack: () => void) {
  const back = window.Telegram?.WebApp?.BackButton
  if (!back) return
  if (attached) back.offClick(attached)
  attached = onBack
  back.onClick(onBack)
  if (enabled) back.show()
  else back.hide()
}
