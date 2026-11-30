import { useEffect, useState } from 'react'
import { Frame } from './components/Frame'
import { WelcomeScreen } from './screens/WelcomeScreen'
import { HomeScreen } from './screens/HomeScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { StatisticsScreen } from './screens/StatisticsScreen'
import { StrategyScreen } from './screens/StrategyScreen'
import { LogoutScreen } from './screens/LogoutScreen'
import { defaultStrategy, strategyStorageKey } from './data'
import { go, homePath, parseRoute, type Performance, type Route } from './routes'
import { bindTelegramBack, prepareTelegram } from './telegram'

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [nextPerformance, setNextPerformance] = useState<Exclude<Performance, 'none'>>('positive')
  const [strategyReset, setStrategyReset] = useState(0)

  useEffect(() => {
    prepareTelegram()
    const onHash = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const subScreen = route.name !== 'welcome' && !(route.name === 'home' && !route.menu)
    bindTelegramBack(subScreen, () => {
      if (route.name === 'home' && route.menu) {
        go(homePath(route.performance))
        return
      }
      window.history.back()
    })
  }, [route])

  function startTrading() {
    const performance = nextPerformance
    setNextPerformance(performance === 'positive' ? 'negative' : 'positive')
    go(homePath(performance))
  }

  function confirmLogout() {
    localStorage.setItem(strategyStorageKey, JSON.stringify(defaultStrategy))
    setStrategyReset((value) => value + 1)
    setNextPerformance('positive')
    go('/')
  }

  let screen
  if (route.name === 'welcome') {
    screen = <WelcomeScreen onStart={() => go('/home')} />
  } else if (route.name === 'home') {
    screen = (
      <HomeScreen
        performance={route.performance}
        menuOpen={route.menu}
        onOpenMenu={() => go(homePath(route.performance, true))}
        onCloseMenu={() => go(homePath(route.performance))}
        onStart={startTrading}
        onStop={() => go('/home')}
        onHistory={() => go('/history')}
        onStatistics={() => go('/statistics')}
        onStrategy={() => go('/strategy')}
        onLogout={() => go('/logout')}
      />
    )
  } else if (route.name === 'history') {
    screen = <HistoryScreen />
  } else if (route.name === 'statistics') {
    screen = <StatisticsScreen />
  } else if (route.name === 'strategy') {
    screen = <StrategyScreen resetToken={strategyReset} />
  } else {
    screen = <LogoutScreen onConfirm={confirmLogout} />
  }

  return <Frame>{screen}</Frame>
}
