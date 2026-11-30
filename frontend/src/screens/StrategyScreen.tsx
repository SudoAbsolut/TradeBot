import { useEffect, useState } from 'react'
import { defaultStrategy, strategyStorageKey, type StrategySettings } from '../data'
import target from '../assets/target.png'

function loadStrategy(): StrategySettings {
  try {
    const raw = localStorage.getItem(strategyStorageKey)
    if (!raw) return defaultStrategy
    const parsed = JSON.parse(raw) as Partial<StrategySettings>
    return { ...defaultStrategy, ...parsed }
  } catch {
    return defaultStrategy
  }
}

export function StrategyScreen({ resetToken }: { resetToken: number }) {
  const [settings, setSettings] = useState<StrategySettings>(loadStrategy)

  useEffect(() => {
    setSettings(loadStrategy())
  }, [resetToken])

  useEffect(() => {
    localStorage.setItem(strategyStorageKey, JSON.stringify(settings))
  }, [settings])

  function update(key: keyof StrategySettings, value: string) {
    setSettings((current) => ({ ...current, [key]: value }))
  }

  return (
    <section className="screen strategy">
      <img className="strategy-target" src={target} width={200} height={200} alt="" />
      <h1 className="strategy-heading">настрой свою стратегию</h1>
      <div className="strategy-panel">
        <p className="strategy-copy strategy-copy-limits">
          сумма, ниже или выше которой бот не сможет открыть сделку
        </p>
        <input
          className="strategy-field strategy-min"
          aria-label="Минимальная сумма сделки"
          value={settings.min}
          onChange={(event) => update('min', event.target.value)}
        />
        <input
          className="strategy-field strategy-max"
          aria-label="Максимальная сумма сделки"
          value={settings.max}
          onChange={(event) => update('max', event.target.value)}
        />
        <p className="strategy-copy strategy-copy-percent">
          Процент от баланса, по которому бот будет рассчитывать сумму сделки
        </p>
        <input
          className="strategy-field strategy-percent"
          aria-label="Процент от баланса"
          value={settings.percent}
          onChange={(event) => update('percent', event.target.value)}
        />
        <p className="strategy-copy strategy-copy-recovery">перекрытие после неудачной сделки</p>
        <input
          className="strategy-field strategy-recovery"
          aria-label="Перекрытие после неудачной сделки"
          value={settings.recovery}
          onChange={(event) => update('recovery', event.target.value)}
        />
      </div>
    </section>
  )
}
