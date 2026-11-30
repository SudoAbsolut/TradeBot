import type { Trade } from '../types'
import cardWin from '../assets/card-win.svg'
import cardLoss from '../assets/card-loss.svg'
import cardPending from '../assets/card-pending.svg'
import badge from '../assets/badge.svg'
import tradeUp from '../assets/trade-up.png'
import tradeDown from '../assets/trade-down.png'

const backgrounds = {
  win: cardWin,
  loss: cardLoss,
  pending: cardPending,
}

export function TradeCard({ trade }: { trade: Trade }) {
  const directionLabel = trade.direction === 'up' ? 'вверх' : 'вниз'
  return (
    <article
      className="trade-card"
      aria-label={`${trade.pair} ${trade.time} ${directionLabel} ${trade.amount}`}
    >
      <img
        className="trade-card-bg"
        src={backgrounds[trade.tone]}
        width={300}
        height={60}
        alt=""
      />
      <span className="trade-pair">{trade.pair}</span>
      <span className="trade-rate">{trade.rate}</span>
      <span className="trade-time">{trade.time}</span>
      <span className="trade-dir">
        <img className="trade-badge" src={badge} width={15} height={15} alt="" />
        <span className={`trade-arrow ${trade.direction}`}>
          <img src={trade.direction === 'up' ? tradeUp : tradeDown} alt="" />
        </span>
      </span>
      <span className="trade-amount">{trade.amount}</span>
      <span className="trade-payout">{trade.payout}</span>
      {trade.profit ? <span className="trade-profit">{trade.profit}</span> : null}
    </article>
  )
}
