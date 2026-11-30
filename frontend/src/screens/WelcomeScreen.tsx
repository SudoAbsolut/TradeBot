import candles from '../assets/candles.png'

export function WelcomeScreen({ onStart }: { onStart: () => void }) {
  return (
    <section className="screen welcome">
      <div className="candles">
        <img src={candles} alt="" />
      </div>
      <div className="intro">
        <p>
          Трейдинг бот, предназначенный для автоматической торговли по сигналам{' '}
          <span className="accent">13% SQUAD</span>
        </p>
        <p>
          на бинарном опционе <span className="accent">PocketOption</span>
        </p>
      </div>
      <button className="welcome-start" type="button" onClick={onStart}>
        начать
      </button>
    </section>
  )
}
