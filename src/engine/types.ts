export type CardColor = 'red' | 'blue' | 'green' | 'yellow'

export type NumberValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
export type ActionValue = 'skip' | 'reverse' | 'draw2'
export type WildValue = 'wild' | 'wild4'
export type CardValue = NumberValue | ActionValue | WildValue

export interface UnoCard {
  id: string
  color: CardColor | 'wild'
  value: CardValue
}

export type AIDifficulty = 'easy' | 'medium' | 'hard'
export type GameMode = 'ai' | 'pass-and-play' | 'online'
export type GameSpeed = 'slow' | 'medium' | 'fast'
export type FinishMode = 'last-place' | 'first-winner'

export interface HouseRules {
  stacking: boolean
  drawUntilPlayable: boolean
  sevenZero: boolean
  jumpIn: boolean
  playPairs: boolean
}

export interface Player {
  id: string
  name: string
  avatar: string
  isAI: boolean
  peerId?: string
  clientToken?: string
  connected?: boolean
  hand: UnoCard[]
  score: number
  saidUno: boolean
  unoVulnerable: boolean
  finishedRank: number | null
}

export type GameStatus =
  | 'setup'
  | 'playing'
  | 'choosing-color'
  | 'choosing-swap'
  | 'drawn-decision'
  | 'pass-handoff'
  | 'round-over'
  | 'match-over'

export type EventKind =
  | 'play'
  | 'draw'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4'
  | 'uno'
  | 'catch'
  | 'swap'
  | 'rotate'
  | 'stack-penalty'
  | 'jump-in'
  | 'pair'
  | 'rank-out'
  | 'win'
  | 'info'

export interface GameEvent {
  id: string
  kind: EventKind
  playerName: string
  actorIndex?: number
  targetName?: string
  targetIndex?: number
  color?: CardColor
  value?: CardValue
  count?: number
  rank?: number
  timestamp: number
}

export interface GameConfig {
  mode: GameMode
  playerCount: number
  playerNames: string[]
  difficulty: AIDifficulty
  speed: GameSpeed
  finishMode: FinishMode
  targetScore: number
  rules: HouseRules
}

export interface OnlineSeatSeed {
  id: string
  name: string
  avatar: string
  isAI: boolean
  peerId?: string
  clientToken?: string
  connected?: boolean
}

export interface GameState {
  status: GameStatus
  config: GameConfig
  players: Player[]
  currentPlayerIndex: number
  direction: 1 | -1
  drawPile: UnoCard[]
  discardPile: UnoCard[]
  activeColor: CardColor
  pendingDrawCount: number
  pendingWildCard: UnoCard | null
  pendingPairCardIds?: [string, string] | null
  drawnPlayableCardId: string | null
  finishOrder: number[]
  winnerIndex: number | null
  loserIndex: number | null
  roundNumber: number
  deckCount: number
  lastEvent: GameEvent | null
  eventLog: GameEvent[]
}
