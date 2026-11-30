/// <reference types="vite/client" />

interface TelegramBackButton {
  show(): void
  hide(): void
  onClick(handler: () => void): void
  offClick(handler: () => void): void
}

interface TelegramWebApp {
  ready(): void
  expand(): void
  openLink?: (url: string) => void
  BackButton: TelegramBackButton
}

interface Window {
  Telegram?: {
    WebApp: TelegramWebApp
  }
}
