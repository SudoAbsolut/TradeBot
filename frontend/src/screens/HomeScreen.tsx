import { TradeCard } from '../components/TradeCard'
import type { SessionView } from '../types'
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
import { openExternal } from '../telegram'

type Props = {
  session: SessionView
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
  session,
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
  const name = session.email
  return (
    <section className="screen home">
      <div className="sheet" />
      {!menuOpen ? (
        <button className="avatar-button" type="button" onClick={onOpenMenu} aria-label={name ?? 'Аккаунт'}>
          <span className="avatar">
            <img src={avatar} alt="" />
          </span>
        </button>
      ) : null}
      {session.accountLabel ? (
        <div className="account">
          <span>{session.accountLabel}</span>
          <img src={chevron} width={30} height={30} alt="" />
        </div>
      ) : null}
      {session.balance ? <p className="balance">{session.balance}</p> : null}
      {session.change ? (
        <>
          <img
            className={`change-icon change-icon-${session.change.direction === 'up' ? 'positive' : 'negative'}`}
            src={session.change.direction === 'up' ? changeUp : changeDown}
            width={30}
            height={30}
            alt=""
          />
          <p className={`change change-${session.change.direction === 'up' ? 'positive' : 'negative'}`}>
            {session.change.amount}
          </p>
        </>
      ) : null}
      {session.trades.length === 0 ? <p className="empty-trades">сегодня еще нет сделок</p> : null}
      {session.trades.length > 0 ? (
        <div className="home-cards">
          {session.trades.map((trade, index) => (
            <TradeCard key={`${trade.time}-${index}`} trade={trade} />
          ))}
        </div>
      ) : null}
      {session.trading ? (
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
            {name ? <span className="profile-name">{name}</span> : null}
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
            <button
              className="menu-item"
              type="button"
              onClick={() => openExternal('https://pocketoption.com/en/login/')}
            >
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
