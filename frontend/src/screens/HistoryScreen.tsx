import { TradeCard } from '../components/TradeCard'
import type { HistoryDay } from '../types'

export function HistoryScreen({ days }: { days: HistoryDay[] }) {
  return (
    <section className="screen screen-scroll history">
      <button className="calendar" type="button">
        Календарь
      </button>
      {days.length === 0 ? <p className="history-empty">сегодня еще нет сделок</p> : null}
      {days.map((day) => (
        <div key={day.date}>
          <h2 className="history-date">{day.date}</h2>
          <div className="history-list">
            {day.trades.map((trade, index) => (
              <TradeCard key={`${day.date}-${index}`} trade={trade} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
