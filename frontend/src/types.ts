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

export type HistoryDay = {
  date: string
  trades: Trade[]
}

export type StrategySettings = {
  min: string
  max: string
  percent: string
  recovery: string
}

export type BalanceChange = {
  amount: string
  direction: 'up' | 'down'
}

export type SessionView = {
  authenticated: boolean
  email: string | null
  accountLabel: string | null
  balance: string | null
  change: BalanceChange | null
  trading: boolean
  trades: Trade[]
  history: HistoryDay[]
  strategy: StrategySettings
}

export const emptyStrategy: StrategySettings = {
  min: '',
  max: '',
  percent: '',
  recovery: '',
}

export const emptySession: SessionView = {
  authenticated: false,
  email: null,
  accountLabel: null,
  balance: null,
  change: null,
  trading: false,
  trades: [],
  history: [],
  strategy: emptyStrategy,
}
