import { useEffect, useState } from 'react'
import { Frame } from './components/Frame'
import { WelcomeScreen } from './screens/WelcomeScreen'
import { LoginScreen } from './screens/LoginScreen'
import { HomeScreen } from './screens/HomeScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { StatisticsScreen } from './screens/StatisticsScreen'
import { StrategyScreen } from './screens/StrategyScreen'
import { LogoutScreen } from './screens/LogoutScreen'
import { loadSession, logout, setTrading } from './api'
import { go, homePath, parseRoute, type Route } from './routes'
import { bindTelegramBack, prepareTelegram } from './telegram'
import { emptySession, type SessionView } from './types'

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [session, setSession] = useState<SessionView>(emptySession)
  const [strategyReset, setStrategyReset] = useState(0)

  useEffect(() => {
    prepareTelegram()
    const onHash = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    let cancel = false
    loadSession()
      .then((next) => {
        if (!cancel) setSession(next)
      })
      .catch(() => {
        if (!cancel) setSession(emptySession)
      })
    return () => {
      cancel = true
    }
  }, [strategyReset])

  useEffect(() => {
    if (route.name === 'login' && session.authenticated) {
      go('/home')
    }
  }, [route.name, session.authenticated])

  useEffect(() => {
    const subScreen = route.name !== 'welcome' && route.name !== 'login' && !(route.name === 'home' && !route.menu)
    bindTelegramBack(subScreen, () => {
      if (route.name === 'home' && route.menu) {
        go(homePath())
        return
      }
      window.history.back()
    })
  }, [route])

  async function startTrading() {
    if (!session.authenticated) {
      go('/login')
      return
    }
    try {
      setSession(await setTrading(true))
    } catch {
      go('/login')
    }
  }

  async function stopTrading() {
    try {
      setSession(await setTrading(false))
    } catch {
      go('/login')
    }
  }

  async function confirmLogout() {
    await logout()
    setSession(emptySession)
    setStrategyReset((value) => value + 1)
    go('/')
  }

  if (route.name === 'login' && !session.authenticated) {
    return (
      <LoginScreen
        onSuccess={(next) => {
          setSession(next)
          go('/home')
        }}
      />
    )
  }

  let screen
  if (route.name === 'welcome' || route.name === 'login') {
    screen = <WelcomeScreen onStart={() => go(session.authenticated ? '/home' : '/login')} />
  } else if (route.name === 'home') {
    screen = (
      <HomeScreen
        session={session}
        menuOpen={route.menu}
        onOpenMenu={() => go(homePath(true))}
        onCloseMenu={() => go(homePath())}
        onStart={() => void startTrading()}
        onStop={() => void stopTrading()}
        onHistory={() => go('/history')}
        onStatistics={() => go('/statistics')}
        onStrategy={() => go('/strategy')}
        onLogout={() => go('/logout')}
      />
    )
  } else if (route.name === 'history') {
    screen = <HistoryScreen days={session.history} />
  } else if (route.name === 'statistics') {
    screen = <StatisticsScreen />
  } else if (route.name === 'strategy') {
    screen = <StrategyScreen resetToken={strategyReset} />
  } else {
    screen = <LogoutScreen onConfirm={() => void confirmLogout()} />
  }

  return <Frame>{screen}</Frame>
}
