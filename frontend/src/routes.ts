export type Route =
  | { name: 'welcome' }
  | { name: 'login' }
  | { name: 'home'; menu: boolean }
  | { name: 'history' }
  | { name: 'statistics' }
  | { name: 'strategy' }
  | { name: 'logout' }

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  switch (path) {
    case '/':
      return { name: 'welcome' }
    case '/login':
      return { name: 'login' }
    case '/home':
    case '/home/positive':
    case '/home/negative':
      return { name: 'home', menu: false }
    case '/home/menu':
    case '/home/positive/menu':
    case '/home/negative/menu':
      return { name: 'home', menu: true }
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

export function homePath(menu = false): string {
  return menu ? '/home/menu' : '/home'
}

export function go(path: string) {
  const next = `#${path}`
  if (window.location.hash !== next) window.location.hash = path
}
