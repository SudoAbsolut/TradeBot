import { historyDays } from '../data'
import { TradeCard } from '../components/TradeCard'

export function HistoryScreen() {
  return (
    <section className="screen screen-scroll history">
      <button className="calendar" type="button">
        Календарь
      </button>
      {historyDays.map((day) => (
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
