export type Performance = 'none' | 'positive' | 'negative'

export type Route =
  | { name: 'welcome' }
  | { name: 'home'; performance: Performance; menu: boolean }
  | { name: 'history' }
  | { name: 'statistics' }
  | { name: 'strategy' }
  | { name: 'logout' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  switch (path) {
    case '/':
      return { name: 'welcome' }
    case '/home':
      return { name: 'home', performance: 'none', menu: false }
    case '/home/menu':
      return { name: 'home', performance: 'none', menu: true }
    case '/home/positive':
      return { name: 'home', performance: 'positive', menu: false }
    case '/home/positive/menu':
      return { name: 'home', performance: 'positive', menu: true }
    case '/home/negative':
      return { name: 'home', performance: 'negative', menu: false }
    case '/home/negative/menu':
      return { name: 'home', performance: 'negative', menu: true }
    case '/history':
      return { name: 'history' }
    case '/statistics':
      return { name: 'statistics' }
    case '/strategy':
      return { name: 'strategy' }
    case '/logout':
      return { name: 'logout' }
    default:
      return { name: 'welcome' }
  }
}

export function homePath(performance: Performance, menu = false): string {
  if (performance === 'none') return menu ? '/home/menu' : '/home'
  return menu ? `/home/${performance}/menu` : `/home/${performance}`
}

export function go(path: string) {
  const next = `#${path}`
  if (window.location.hash !== next) window.location.hash = path
}
