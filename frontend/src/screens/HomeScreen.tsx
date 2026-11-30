import type { Performance } from '../routes'
import { negativeTrades, positiveTrades } from '../data'
import { TradeCard } from '../components/TradeCard'
import avatar from '../assets/avatar.png'
import chevron from '../assets/chevron.png'
import changeUp from '../assets/change-up.png'
import changeDown from '../assets/change-down.png'
import iconHistory from '../assets/icon-history.png'
import iconStats from '../assets/icon-stats.png'
import iconStrategy from '../assets/icon-strategy.png'
import iconTelegram from '../assets/icon-telegram.png'
import iconLogout from '../assets/icon-logout.png'
import logoPocket from '../assets/logo-pocket.svg'

type Props = {
  performance: Performance
  menuOpen: boolean
  onOpenMenu: () => void
  onCloseMenu: () => void
  onStart: () => void
  onStop: () => void
  onHistory: () => void
  onStatistics: () => void
  onStrategy: () => void
  onLogout: () => void
}

export function HomeScreen({
  performance,
  menuOpen,
  onOpenMenu,
  onCloseMenu,
  onStart,
  onStop,
  onHistory,
  onStatistics,
  onStrategy,
  onLogout,
}: Props) {
  const trades = performance === 'positive' ? positiveTrades : performance === 'negative' ? negativeTrades : []
  const trading = performance !== 'none'

  return (
    <section className={`screen home home-${performance}`}>
      <div className="sheet" />
      {!menuOpen ? (
        <button className="avatar-button" type="button" onClick={onOpenMenu} aria-label="username">
          <span className="avatar">
            <img src={avatar} alt="" />
          </span>
        </button>
      ) : null}
      <div className="account">
        <span>QT Real</span>
        <img src={chevron} width={30} height={30} alt="" />
      </div>
      <p className="balance">{performance === 'negative' ? '€900' : '€1100'}</p>
      {performance === 'positive' ? (
        <>
          <img className="change-icon change-icon-positive" src={changeUp} width={30} height={30} alt="" />
          <p className="change change-positive">100</p>
        </>
      ) : null}
      {performance === 'negative' ? (
        <>
          <img className="change-icon change-icon-negative" src={changeDown} width={30} height={30} alt="" />
          <p className="change change-negative">100</p>
        </>
      ) : null}
      {performance === 'none' ? <p className="empty-trades">сегодня еще нет сделок</p> : null}
      {trading ? (
        <div className="home-cards">
          {trades.map((trade, index) => (
            <TradeCard key={`${trade.time}-${index}`} trade={trade} />
          ))}
        </div>
      ) : null}
      {trading ? (
        <button className="action action-stop" type="button" onClick={onStop}>
          Остановить торговлю
        </button>
      ) : (
        <button className="action action-start" type="button" onClick={onStart}>
          Начать торговлю
        </button>
      )}
      {menuOpen ? (
        <>
          <button className="menu-overlay" type="button" aria-label="Закрыть меню" onClick={onCloseMenu} />
          <button className="profile-pill" type="button" onClick={onCloseMenu}>
            <span className="avatar">
              <img src={avatar} alt="" />
            </span>
            <span>username</span>
          </button>
          <nav className="menu" aria-label="Аккаунт">
            <button className="menu-item" type="button" onClick={onHistory}>
              <img src={iconHistory} width={30} height={30} alt="" />
              <span>История</span>
            </button>
            <button className="menu-item" type="button" onClick={onStatistics}>
              <img src={iconStats} width={30} height={30} alt="" />
              <span>Статистика</span>
            </button>
            <button className="menu-item" type="button" onClick={onStrategy}>
              <img src={iconStrategy} width={30} height={30} alt="" />
              <span>Стратегия</span>
            </button>
            <button className="menu-item" type="button">
              <img src={iconTelegram} width={30} height={30} alt="" />
              <span>13%SQUAD</span>
            </button>
            <button className="menu-item" type="button">
              <img className="pocket-logo" src={logoPocket} width={30} height={19} alt="" />
              <span>PocketOption</span>
            </button>
            <button className="menu-item menu-logout" type="button" onClick={onLogout}>
              <img src={iconLogout} width={30} height={30} alt="" />
              <span>Выйти</span>
            </button>
          </nav>
        </>
      ) : null}
    </section>
  )
}
