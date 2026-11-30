export type TradeTone = 'win' | 'loss' | 'pending'
export type TradeDirection = 'up' | 'down'

export type Trade = {
  pair: string
  rate: string
  time: string
  direction: TradeDirection
  amount: string
  payout: string
  profit: string | null
  tone: TradeTone
}

const eur = (
  time: string,
  direction: TradeDirection,
  payout: string,
  profit: string | null,
  tone: TradeTone,
): Trade => ({
  pair: 'EUR/USD',
  rate: '+86%',
  time,
  direction,
  amount: '€1',
  payout,
  profit,
  tone,
})

export const positiveTrades: Trade[] = [
  eur('14:00', 'up', '€1.86', '+€0.86', 'win'),
  eur('15:00', 'down', '€1.86', '+€0.86', 'win'),
  eur('16:00', 'up', '€1', null, 'pending'),
  eur('17:00', 'down', '€1.86', '+€0.86', 'win'),
  eur('18:00', 'up', '€1.86', '+€0.86', 'win'),
]

export const negativeTrades: Trade[] = [
  eur('14:00', 'up', '€0', null, 'loss'),
  eur('15:00', 'down', '€0', null, 'loss'),
  eur('16:00', 'up', '€0', null, 'pending'),
  eur('17:00', 'down', '€0', '+€0.86', 'win'),
  eur('18:00', 'up', '€0', null, 'loss'),
]

export const historyDays: { date: string; trades: Trade[] }[] = [
  {
    date: '01.01.2027',
    trades: Array.from({ length: 6 }, () => eur('14:00', 'up', '€1.86', '+€0.86', 'win')),
  },
  {
    date: '02.01.2027',
    trades: Array.from({ length: 4 }, () => eur('14:00', 'up', '€1.86', '+€0.86', 'win')),
  },
]

export type StrategySettings = {
  min: string
  max: string
  percent: string
  recovery: string
}

export const defaultStrategy: StrategySettings = {
  min: '€1',
  max: '-',
  percent: '1%',
  recovery: '2x',
}

export const strategyStorageKey = 'tradebot.strategy'
