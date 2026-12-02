import type {
  AIDifficulty,
  CardColor,
  CardValue,
  EventKind,
  GameConfig,
  GameEvent,
  GameState,
  OnlineSeatSeed,
  Player,
  UnoCard,
} from './types'

export const CARD_COLORS: CardColor[] = ['red', 'blue', 'green', 'yellow']
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 12

export const AI_PROFILES = [
  { name: 'Bot Nova', avatar: '🦊' },
  { name: 'Bot Pixel', avatar: '🤖' },
  { name: 'Bot Blaze', avatar: '🐉' },
  { name: 'Bot Luna', avatar: '🦉' },
  { name: 'Bot Rex', avatar: '🦁' },
  { name: 'Bot Kiko', avatar: '🐼' },
  { name: 'Bot Vega', avatar: '⚡' },
  { name: 'Bot Mochi', avatar: '🐙' },
  { name: 'Bot Zen', avatar: '🐺' },
  { name: 'Bot Aria', avatar: '🦋' },
  { name: 'Bot Titan', avatar: '🦈' },
]

export const HUMAN_AVATARS = [
  '😎',
  '🎮',
  '🌟',
  '🔥',
  '🚀',
  '👑',
  '🦄',
  '💎',
  '🐯',
  '🎯',
  '🍀',
  '⚡',
]

let eventCounter = 0
function makeEvent(
  kind: EventKind,
  playerName: string,
  extra?: Partial<Omit<GameEvent, 'id' | 'kind' | 'playerName' | 'timestamp'>>
): GameEvent {
  eventCounter += 1
  return {
    id: `evt-${Date.now()}-${eventCounter}`,
    kind,
    playerName,
    timestamp: Date.now(),
    ...extra,
  }
}

export function createDeck(deckCount = 1): UnoCard[] {
  const deck: UnoCard[] = []
  let idx = 0

  for (let d = 0; d < deckCount; d++) {
    for (const color of CARD_COLORS) {
      deck.push({ id: `c-${idx++}`, color, value: '0' })

      const doubledValues: CardValue[] = [
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '9',
        'skip',
        'reverse',
        'draw2',
      ]

      for (const value of doubledValues) {
        deck.push({ id: `c-${idx++}`, color, value })
        deck.push({ id: `c-${idx++}`, color, value })
      }
    }

    for (let i = 0; i < 4; i++) {
      deck.push({ id: `c-${idx++}`, color: 'wild', value: 'wild' })
      deck.push({ id: `c-${idx++}`, color: 'wild', value: 'wild4' })
    }
  }

  return deck
}

export function shuffleCards<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function getCardPoints(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') return 20
  return Number.parseInt(card.value, 10) || 0
}

export function calculateHandScore(hand: UnoCard[]): number {
  return hand.reduce((sum, card) => sum + getCardPoints(card), 0)
}

export function getTopDiscard(state: Pick<GameState, 'discardPile'>): UnoCard {
  return state.discardPile[state.discardPile.length - 1]
}

export function getActivePlayerCount(players: Player[]): number {
  return players.filter((p) => p.finishedRank === null).length
}

export function getNextPlayerIndex(
  currentIndex: number,
  direction: 1 | -1,
  playerCount: number,
  steps = 1,
  players?: Player[]
): number {
  if (!players) {
    return (((currentIndex + direction * steps) % playerCount) + playerCount) % playerCount
  }

  const activeCount = getActivePlayerCount(players)
  if (activeCount <= 1) {
    const onlyActive = players.findIndex((p) => p.finishedRank === null)
    return onlyActive !== -1 ? onlyActive : currentIndex
  }

  let idx = currentIndex
  let remaining = steps
  let guard = 0
  while (remaining > 0 && guard < playerCount * (steps + 2)) {
    idx = (((idx + direction) % playerCount) + playerCount) % playerCount
    if (players[idx].finishedRank === null) {
      remaining -= 1
    }
    guard += 1
  }
  return idx
}

export function canPlayCard(
  card: UnoCard,
  topDiscard: UnoCard,
  activeColor: CardColor,
  pendingDrawCount: number,
  stackingEnabled: boolean
): boolean {
  if (pendingDrawCount > 0) {
    if (!stackingEnabled) return false
    if (topDiscard.value === 'draw2') {
      return card.value === 'draw2' || card.value === 'wild4'
    }
    if (topDiscard.value === 'wild4') {
      return card.value === 'wild4'
    }
    return false
  }

  if (card.color === 'wild') return true
  if (card.color === activeColor) return true
  if (card.value === topDiscard.value) return true
  return false
}

export function canJumpInCard(
  card: UnoCard,
  topDiscard: UnoCard,
  pendingDrawCount: number,
  jumpInEnabled: boolean
): boolean {
  if (!jumpInEnabled) return false
  if (topDiscard.color === 'wild' || card.color === 'wild') return false
  if (card.color !== topDiscard.color || card.value !== topDiscard.value) return false
  if (pendingDrawCount > 0 && topDiscard.value !== 'draw2') return false
  return true
}

export function getJumpInCards(state: GameState, playerIndex: number): UnoCard[] {
  if (state.status !== 'playing') return []
  if (!state.config.rules.jumpIn) return []
  if (playerIndex === state.currentPlayerIndex) return []
  const player = state.players[playerIndex]
  if (!player || player.finishedRank !== null) return []
  const topDiscard = getTopDiscard(state)
  return player.hand.filter((card) =>
    canJumpInCard(card, topDiscard, state.pendingDrawCount, state.config.rules.jumpIn)
  )
}

export interface CardPairOption {
  key: string
  cardIds: [string, string]
  color: CardColor | 'wild'
  value: CardValue
}

export function getPlayablePairs(
  state: GameState,
  playerIndex = state.currentPlayerIndex
): CardPairOption[] {
  if (!state.config.rules.playPairs) return []
  const player = state.players[playerIndex]
  if (!player || player.finishedRank !== null) return []
  const topDiscard = getTopDiscard(state)
  const groups = new Map<string, UnoCard[]>()

  for (const card of player.hand) {
    const key = `${card.color}:${card.value}`
    const list = groups.get(key)
    if (list) list.push(card)
    else groups.set(key, [card])
  }

  const pairs: CardPairOption[] = []
  for (const [key, list] of groups.entries()) {
    if (list.length >= 2) {
      const sample = list[0]
      if (
        canPlayCard(
          sample,
          topDiscard,
          state.activeColor,
          state.pendingDrawCount,
          state.config.rules.stacking
        )
      ) {
        pairs.push({
          key,
          cardIds: [list[0].id, list[1].id],
          color: sample.color,
          value: sample.value,
        })
      }
    }
  }
  return pairs
}

export function getPlayableCards(state: GameState, playerIndex = state.currentPlayerIndex): UnoCard[] {
  const player = state.players[playerIndex]
  if (!player || player.finishedRank !== null) return []
  const topDiscard = getTopDiscard(state)
  return player.hand.filter((card) =>
    canPlayCard(
      card,
      topDiscard,
      state.activeColor,
      state.pendingDrawCount,
      state.config.rules.stacking
    )
  )
}

function drawFromPile(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  count: number,
  rng: () => number = Math.random
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[] } {
  let currentDraw = [...drawPile]
  let currentDiscard = [...discardPile]
  const drawn: UnoCard[] = []

  for (let i = 0; i < count; i++) {
    if (currentDraw.length === 0) {
      if (currentDiscard.length <= 1) break
      const top = currentDiscard[currentDiscard.length - 1]
      const recyclable = currentDiscard.slice(0, -1)
      currentDraw = shuffleCards(recyclable, rng)
      currentDiscard = [top]
    }
    const card = currentDraw.pop()
    if (card) drawn.push(card)
  }

  return { drawn, drawPile: currentDraw, discardPile: currentDiscard }
}

function pickInitialActiveColor(card: UnoCard, rng: () => number = Math.random): CardColor {
  if (card.color !== 'wild') return card.color
  return CARD_COLORS[Math.floor(rng() * CARD_COLORS.length)]
}

export function createInitialGameState(
  config: GameConfig,
  existingScores?: number[],
  roundNumber = 1,
  rng: () => number = Math.random,
  onlineSeats?: OnlineSeatSeed[]
): GameState {
  const playerCount = onlineSeats
    ? Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, onlineSeats.length))
    : Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, config.playerCount))

  const deckCount = playerCount >= 6 ? 2 : 1
  let deck = shuffleCards(createDeck(deckCount), rng)

  const players: Player[] = []
  for (let i = 0; i < playerCount; i++) {
    const seed = onlineSeats?.[i]
    const isAI = seed ? seed.isAI : config.mode === 'ai' && i > 0
    const aiProfile = AI_PROFILES[(i - 1 + AI_PROFILES.length) % AI_PROFILES.length]
    const fallbackName = isAI ? aiProfile.name : `Người chơi ${i + 1}`
    const name = seed?.name || config.playerNames[i]?.trim() || fallbackName
    const avatar = seed?.avatar || (isAI ? aiProfile.avatar : HUMAN_AVATARS[i % HUMAN_AVATARS.length])
    const hand = deck.splice(deck.length - 7, 7)

    players.push({
      id: seed?.id ?? `p-${i}`,
      name,
      avatar,
      isAI,
      peerId: seed?.peerId,
      clientToken: seed?.clientToken,
      connected: seed?.connected ?? true,
      hand,
      score: existingScores?.[i] ?? 0,
      saidUno: false,
      unoVulnerable: false,
      finishedRank: null,
    })
  }

  let starterCard = deck.pop()!
  while (starterCard.value === 'wild4') {
    deck.unshift(starterCard)
    deck = shuffleCards(deck, rng)
    starterCard = deck.pop()!
  }

  const discardPile: UnoCard[] = [starterCard]
  let drawPile = deck
  const activeColor = pickInitialActiveColor(starterCard, rng)
  let currentPlayerIndex = 0
  let direction: 1 | -1 = 1
  let lastEvent = makeEvent('info', players[0].name, {
    actorIndex: 0,
    color: activeColor,
    value: starterCard.value,
  })

  if (starterCard.value === 'skip') {
    lastEvent = makeEvent('skip', players[0].name, {
      actorIndex: 0,
      targetIndex: 0,
      color: activeColor,
    })
    currentPlayerIndex = getNextPlayerIndex(0, direction, playerCount, 1, players)
  } else if (starterCard.value === 'reverse') {
    if (playerCount === 2) {
      currentPlayerIndex = getNextPlayerIndex(0, direction, playerCount, 1, players)
    } else {
      direction = -1
      currentPlayerIndex = playerCount - 1
    }
    lastEvent = makeEvent('reverse', players[currentPlayerIndex].name, {
      actorIndex: currentPlayerIndex,
      color: activeColor,
    })
  } else if (starterCard.value === 'draw2') {
    const res = drawFromPile(drawPile, discardPile, 2, rng)
    drawPile = res.drawPile
    players[0].hand.push(...res.drawn)
    lastEvent = makeEvent('draw2', players[0].name, {
      actorIndex: 0,
      targetIndex: 0,
      targetName: players[0].name,
      color: activeColor,
      value: 'draw2',
      count: res.drawn.length,
    })
    currentPlayerIndex = getNextPlayerIndex(0, direction, playerCount, 1, players)
  }

  const needsPassHandoff = config.mode === 'pass-and-play' && !players[currentPlayerIndex].isAI

  return {
    status: needsPassHandoff ? 'pass-handoff' : 'playing',
    config: { ...config, playerCount },
    players,
    currentPlayerIndex,
    direction,
    drawPile,
    discardPile,
    activeColor,
    pendingDrawCount: 0,
    pendingWildCard: null,
    drawnPlayableCardId: null,
    finishOrder: [],
    winnerIndex: null,
    loserIndex: null,
    roundNumber,
    deckCount,
    lastEvent,
    eventLog: [lastEvent],
  }
}

function appendEvent(state: GameState, event: GameEvent): Pick<GameState, 'lastEvent' | 'eventLog'> {
  return {
    lastEvent: event,
    eventLog: [event, ...state.eventLog].slice(0, 30),
  }
}

function finalizeTurnStatus(state: GameState, nextIdx: number): GameState {
  if (state.status === 'round-over' || state.status === 'match-over') return state
  if (state.status === 'choosing-color' || state.status === 'choosing-swap') return state

  const nextPlayer = state.players[nextIdx]
  const status =
    state.config.mode === 'pass-and-play' && !nextPlayer.isAI ? 'pass-handoff' : 'playing'

  return {
    ...state,
    currentPlayerIndex: nextIdx,
    status,
    drawnPlayableCardId: null,
  }
}

export function playCard(
  state: GameState,
  cardId: string,
  chosenColor?: CardColor,
  swapTargetIndex?: number,
  rng: () => number = Math.random
): GameState {
  if (state.status !== 'playing' && state.status !== 'drawn-decision') return state

  const playerIdx = state.currentPlayerIndex
  const player = state.players[playerIdx]
  if (!player || player.finishedRank !== null) return state

  const cardIndex = player.hand.findIndex((c) => c.id === cardId)
  if (cardIndex === -1) return state

  const card = player.hand[cardIndex]
  const topDiscard = getTopDiscard(state)

  if (
    !canPlayCard(
      card,
      topDiscard,
      state.activeColor,
      state.pendingDrawCount,
      state.config.rules.stacking
    )
  ) {
    return state
  }

  if (card.color === 'wild' && !chosenColor) {
    return {
      ...state,
      status: 'choosing-color',
      pendingWildCard: card,
      pendingPairCardIds: null,
      drawnPlayableCardId: null,
    }
  }

  return commitCardsPlay(state, [card], chosenColor, swapTargetIndex, rng, false)
}

export function playCardPair(
  state: GameState,
  cardIds: [string, string],
  chosenColor?: CardColor,
  rng: () => number = Math.random
): GameState {
  if (state.status !== 'playing' || !state.config.rules.playPairs) return state
  if (cardIds[0] === cardIds[1]) return state

  const player = state.players[state.currentPlayerIndex]
  if (!player || player.finishedRank !== null) return state

  const c1 = player.hand.find((c) => c.id === cardIds[0])
  const c2 = player.hand.find((c) => c.id === cardIds[1])
  if (!c1 || !c2 || c1.color !== c2.color || c1.value !== c2.value) return state

  const topDiscard = getTopDiscard(state)
  if (
    !canPlayCard(
      c1,
      topDiscard,
      state.activeColor,
      state.pendingDrawCount,
      state.config.rules.stacking
    )
  ) {
    return state
  }

  if (c1.color === 'wild' && !chosenColor) {
    return {
      ...state,
      status: 'choosing-color',
      pendingWildCard: c1,
      pendingPairCardIds: cardIds,
      drawnPlayableCardId: null,
    }
  }

  return commitCardsPlay(state, [c1, c2], chosenColor, undefined, rng, false)
}

export function jumpInCard(
  state: GameState,
  jumperIndex: number,
  cardId: string,
  rng: () => number = Math.random
): GameState {
  if (state.status !== 'playing' || !state.config.rules.jumpIn) return state
  if (jumperIndex === state.currentPlayerIndex) return state

  const jumper = state.players[jumperIndex]
  if (!jumper || jumper.finishedRank !== null) return state

  const card = jumper.hand.find((c) => c.id === cardId)
  if (!card) return state

  const topDiscard = getTopDiscard(state)
  if (!canJumpInCard(card, topDiscard, state.pendingDrawCount, true)) return state

  const jumpedState: GameState = {
    ...state,
    currentPlayerIndex: jumperIndex,
    drawnPlayableCardId: null,
  }
  return commitCardsPlay(jumpedState, [card], undefined, undefined, rng, true)
}

export function resolveWildColor(
  state: GameState,
  chosenColor: CardColor,
  rng: () => number = Math.random
): GameState {
  if (state.status !== 'choosing-color' || !state.pendingWildCard) return state
  const player = state.players[state.currentPlayerIndex]
  if (state.pendingPairCardIds) {
    const c1 = player.hand.find((c) => c.id === state.pendingPairCardIds![0])
    const c2 = player.hand.find((c) => c.id === state.pendingPairCardIds![1])
    if (c1 && c2) {
      return commitCardsPlay(state, [c1, c2], chosenColor, undefined, rng, false)
    }
  }
  return commitCardsPlay(state, [state.pendingWildCard], chosenColor, undefined, rng, false)
}

function commitCardsPlay(
  state: GameState,
  cardsToPlay: UnoCard[],
  chosenColor?: CardColor,
  swapTargetIndex?: number,
  rng: () => number = Math.random,
  isJumpIn = false
): GameState {
  const playerIdx = state.currentPlayerIndex
  const playerCount = state.players.length
  const players = state.players.map((p) => ({ ...p, hand: [...p.hand] }))
  const currentPlayer = players[playerIdx]
  const card = cardsToPlay[0]
  const playCount = cardsToPlay.length

  for (const c of cardsToPlay) {
    const idx = currentPlayer.hand.findIndex((h) => h.id === c.id)
    if (idx === -1) return state
    currentPlayer.hand.splice(idx, 1)
  }
  const discardPile = [...state.discardPile, ...cardsToPlay]
  let drawPile = [...state.drawPile]
  const finishOrder = [...state.finishOrder]

  if (currentPlayer.hand.length === 1) {
    currentPlayer.unoVulnerable = !currentPlayer.saidUno
  } else {
    currentPlayer.saidUno = false
    currentPlayer.unoVulnerable = false
  }

  let direction = state.direction
  const activeColor: CardColor = card.color === 'wild' ? chosenColor ?? state.activeColor : card.color
  let pendingDrawCount = state.pendingDrawCount
  let steps = 1
  let evt = makeEvent(
    isJumpIn ? 'jump-in' : playCount === 2 ? 'pair' : 'play',
    currentPlayer.name,
    {
      actorIndex: playerIdx,
      color: activeColor,
      value: card.value,
      count: playCount,
    }
  )

  const playerEmptiedHand = currentPlayer.hand.length === 0
  if (playerEmptiedHand) {
    const rank = finishOrder.length + 1
    currentPlayer.finishedRank = rank
    finishOrder.push(playerIdx)
  }

  const remainingActiveCount = getActivePlayerCount(players)
  const isFirstWinnerMode = state.config.finishMode === 'first-winner'

  if (playerEmptiedHand && (isFirstWinnerMode || remainingActiveCount <= 1)) {
    if (card.value === 'draw2' || card.value === 'wild4') {
      const penaltyTotal =
        pendingDrawCount + (card.value === 'wild4' ? 4 : 2) * playCount
      const victimIdx = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
      const res = drawFromPile(drawPile, discardPile, penaltyTotal, rng)
      drawPile = res.drawPile
      players[victimIdx].hand.push(...res.drawn)
    }

    let loserIndex: number | null = null
    if (!isFirstWinnerMode) {
      const lastIdx = players.findIndex((p) => p.finishedRank === null)
      if (lastIdx !== -1) {
        players[lastIdx].finishedRank = finishOrder.length + 1
        finishOrder.push(lastIdx)
        loserIndex = lastIdx
      }
    }

    const firstWinnerIdx = finishOrder[0] ?? playerIdx
    let roundPoints = 0
    if (isFirstWinnerMode) {
      roundPoints = players.reduce(
        (total, p, idx) => (idx === firstWinnerIdx ? total : total + calculateHandScore(p.hand)),
        0
      )
      players[firstWinnerIdx].score += roundPoints
    } else {
      const loserPoints = loserIndex !== null ? calculateHandScore(players[loserIndex].hand) : 0
      finishOrder.forEach((pIdx, rankIdx) => {
        const rankBonus = Math.max(0, (playerCount - 1 - rankIdx) * 25)
        const pts = rankIdx === 0 ? rankBonus + loserPoints : rankBonus
        players[pIdx].score += pts
        if (rankIdx === 0) roundPoints = pts
      })
    }

    const targetScore = state.config.targetScore
    const highestScore = Math.max(...players.map((p) => p.score))
    const isMatchOver = targetScore === 0 || highestScore >= targetScore
    const winEvt = makeEvent('win', players[firstWinnerIdx].name, {
      actorIndex: firstWinnerIdx,
      targetIndex: loserIndex ?? undefined,
      targetName: loserIndex !== null ? players[loserIndex].name : undefined,
      count: roundPoints,
    })

    return {
      ...state,
      players,
      discardPile,
      drawPile,
      activeColor,
      pendingWildCard: null,
      pendingPairCardIds: null,
      drawnPlayableCardId: null,
      pendingDrawCount: 0,
      finishOrder,
      winnerIndex: firstWinnerIdx,
      loserIndex,
      status: isMatchOver ? 'match-over' : 'round-over',
      ...appendEvent(state, winEvt),
    }
  }

  const activeBeforeMove = remainingActiveCount + (playerEmptiedHand ? 1 : 0)

  if (card.value === 'reverse') {
    if (playCount === 2) {
      // Two Reverses flip direction twice (= unchanged)
      if (remainingActiveCount === 2 && !playerEmptiedHand) {
        steps = 1
      }
    } else if (remainingActiveCount === 2 && !playerEmptiedHand) {
      steps = 2
    } else if (activeBeforeMove === 2 && playerEmptiedHand) {
      steps = 1
    } else {
      direction = (direction === 1 ? -1 : 1) as 1 | -1
    }
    if (!isJumpIn && playCount === 1) {
      evt = makeEvent('reverse', currentPlayer.name, {
        actorIndex: playerIdx,
        color: activeColor,
        value: 'reverse',
      })
    }
  } else if (card.value === 'skip') {
    const skipPower = playCount
    steps = playerEmptiedHand ? skipPower : 1 + skipPower
    if (remainingActiveCount >= 2 && skipPower >= remainingActiveCount) {
      steps = (skipPower % remainingActiveCount) + (playerEmptiedHand ? 0 : 1)
    }
    const skippedIdx = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
    if (!isJumpIn && playCount === 1) {
      evt = makeEvent('skip', currentPlayer.name, {
        actorIndex: playerIdx,
        targetName: players[skippedIdx].name,
        targetIndex: skippedIdx,
        color: activeColor,
        value: 'skip',
      })
    }
  } else if (card.value === 'draw2') {
    const addAmount = 2 * playCount
    if (state.config.rules.stacking) {
      pendingDrawCount += addAmount
      const nextIdxPreview = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
      if (!isJumpIn && playCount === 1) {
        evt = makeEvent('draw2', currentPlayer.name, {
          actorIndex: playerIdx,
          targetName: players[nextIdxPreview].name,
          color: activeColor,
          value: 'draw2',
          count: pendingDrawCount,
        })
      }
    } else {
      const victimIdx = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
      const res = drawFromPile(drawPile, discardPile, addAmount, rng)
      drawPile = res.drawPile
      players[victimIdx].hand.push(...res.drawn)
      players[victimIdx].saidUno = false
      players[victimIdx].unoVulnerable = false
      steps = 2
      if (!isJumpIn && playCount === 1) {
        evt = makeEvent('draw2', currentPlayer.name, {
          actorIndex: playerIdx,
          targetName: players[victimIdx].name,
          targetIndex: victimIdx,
          color: activeColor,
          value: 'draw2',
          count: res.drawn.length,
        })
      }
    }
  } else if (card.value === 'wild4') {
    const addAmount = 4 * playCount
    if (state.config.rules.stacking) {
      pendingDrawCount += addAmount
      const nextIdxPreview = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
      if (!isJumpIn && playCount === 1) {
        evt = makeEvent('wild4', currentPlayer.name, {
          actorIndex: playerIdx,
          targetName: players[nextIdxPreview].name,
          color: activeColor,
          value: 'wild4',
          count: pendingDrawCount,
        })
      }
    } else {
      const victimIdx = getNextPlayerIndex(playerIdx, direction, playerCount, 1, players)
      const res = drawFromPile(drawPile, discardPile, addAmount, rng)
      drawPile = res.drawPile
      players[victimIdx].hand.push(...res.drawn)
      players[victimIdx].saidUno = false
      players[victimIdx].unoVulnerable = false
      steps = 2
      if (!isJumpIn && playCount === 1) {
        evt = makeEvent('wild4', currentPlayer.name, {
          actorIndex: playerIdx,
          targetName: players[victimIdx].name,
          targetIndex: victimIdx,
          color: activeColor,
          value: 'wild4',
          count: res.drawn.length,
        })
      }
    }
  } else if (card.value === 'wild' && !isJumpIn && playCount === 1) {
    evt = makeEvent('wild', currentPlayer.name, {
      actorIndex: playerIdx,
      color: activeColor,
      value: 'wild',
    })
  }

  if (playerEmptiedHand) {
    evt = makeEvent('rank-out', currentPlayer.name, {
      actorIndex: playerIdx,
      rank: currentPlayer.finishedRank ?? finishOrder.length,
      color: activeColor,
      value: card.value,
    })
  }

  // Optional 7-0 house rule (only among active players!)
  if (!playerEmptiedHand && state.config.rules.sevenZero && card.value === '0') {
    const activeIndices = players
      .map((p, idx) => (p.finishedRank === null ? idx : -1))
      .filter((idx) => idx !== -1)
    if (activeIndices.length >= 2) {
      const snapshotHands = activeIndices.map((idx) => players[idx].hand)
      activeIndices.forEach((targetIdx, pos) => {
        const donorPos =
          direction === 1
            ? (pos - 1 + activeIndices.length) % activeIndices.length
            : (pos + 1) % activeIndices.length
        players[targetIdx].hand = snapshotHands[donorPos]
        players[targetIdx].saidUno = players[targetIdx].hand.length === 1
        players[targetIdx].unoVulnerable = false
      })
      evt = makeEvent('rotate', currentPlayer.name, {
        actorIndex: playerIdx,
        color: activeColor,
        value: '0',
      })
    }
  } else if (!playerEmptiedHand && state.config.rules.sevenZero && card.value === '7') {
    const activeOthers = players
      .map((p, idx) => (idx !== playerIdx && p.finishedRank === null ? idx : -1))
      .filter((idx) => idx !== -1)

    if (activeOthers.length === 1 || swapTargetIndex !== undefined) {
      const target =
        swapTargetIndex !== undefined &&
        swapTargetIndex !== playerIdx &&
        players[swapTargetIndex]?.finishedRank === null
          ? swapTargetIndex
          : activeOthers[0]
      if (target !== undefined) {
        const temp = players[playerIdx].hand
        players[playerIdx].hand = players[target].hand
        players[target].hand = temp
        players[playerIdx].saidUno = players[playerIdx].hand.length === 1
        players[playerIdx].unoVulnerable = false
        players[target].saidUno = players[target].hand.length === 1
        players[target].unoVulnerable = false
        evt = makeEvent('swap', currentPlayer.name, {
          actorIndex: playerIdx,
          targetName: players[target].name,
          targetIndex: target,
          color: activeColor,
          value: '7',
        })
      }
    } else if (!currentPlayer.isAI && activeOthers.length > 1) {
      return {
        ...state,
        players,
        drawPile,
        discardPile,
        direction,
        activeColor,
        pendingDrawCount,
        pendingWildCard: null,
        pendingPairCardIds: null,
        drawnPlayableCardId: null,
        finishOrder,
        status: 'choosing-swap',
        ...appendEvent(state, evt),
      }
    } else if (activeOthers.length > 1) {
      let bestTarget = activeOthers[0]
      for (const idx of activeOthers) {
        if (players[idx].hand.length < players[bestTarget].hand.length) {
          bestTarget = idx
        }
      }
      const temp = players[playerIdx].hand
      players[playerIdx].hand = players[bestTarget].hand
      players[bestTarget].hand = temp
      players[playerIdx].saidUno = players[playerIdx].hand.length === 1
      players[playerIdx].unoVulnerable = false
      players[bestTarget].saidUno = players[bestTarget].hand.length === 1
      players[bestTarget].unoVulnerable = false
      evt = makeEvent('swap', currentPlayer.name, {
        actorIndex: playerIdx,
        targetName: players[bestTarget].name,
        targetIndex: bestTarget,
        color: activeColor,
        value: '7',
      })
    }
  }

  const nextIdx = getNextPlayerIndex(playerIdx, direction, playerCount, steps, players)
  const nextState: GameState = {
    ...state,
    players,
    drawPile,
    discardPile,
    direction,
    activeColor,
    pendingDrawCount,
    pendingWildCard: null,
    pendingPairCardIds: null,
    drawnPlayableCardId: null,
    finishOrder,
    status: 'playing',
    ...appendEvent(state, evt),
  }

  return finalizeTurnStatus(nextState, nextIdx)
}

export function resolveSwapTarget(state: GameState, targetIndex: number): GameState {
  if (state.status !== 'choosing-swap') return state
  const playerIdx = state.currentPlayerIndex
  if (
    targetIndex === playerIdx ||
    targetIndex < 0 ||
    targetIndex >= state.players.length ||
    state.players[targetIndex].finishedRank !== null
  ) {
    return state
  }

  const players = state.players.map((p) => ({ ...p, hand: [...p.hand] }))
  const temp = players[playerIdx].hand
  players[playerIdx].hand = players[targetIndex].hand
  players[targetIndex].hand = temp
  players[playerIdx].saidUno = players[playerIdx].hand.length === 1
  players[playerIdx].unoVulnerable = false
  players[targetIndex].saidUno = players[targetIndex].hand.length === 1
  players[targetIndex].unoVulnerable = false

  const evt = makeEvent('swap', players[playerIdx].name, {
    actorIndex: playerIdx,
    targetName: players[targetIndex].name,
    targetIndex,
    color: state.activeColor,
    value: '7',
  })
  const nextIdx = getNextPlayerIndex(playerIdx, state.direction, players.length, 1, players)

  return finalizeTurnStatus(
    {
      ...state,
      players,
      status: 'playing',
      ...appendEvent(state, evt),
    },
    nextIdx
  )
}

export function drawCardsForCurrentPlayer(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (state.status !== 'playing') return state

  const playerIdx = state.currentPlayerIndex
  const players = state.players.map((p) => ({ ...p, hand: [...p.hand] }))
  const currentPlayer = players[playerIdx]
  if (!currentPlayer || currentPlayer.finishedRank !== null) return state

  let drawPile = [...state.drawPile]
  let discardPile = [...state.discardPile]
  const topDiscard = getTopDiscard(state)

  if (state.pendingDrawCount > 0) {
    const res = drawFromPile(drawPile, discardPile, state.pendingDrawCount, rng)
    drawPile = res.drawPile
    discardPile = res.discardPile
    currentPlayer.hand.push(...res.drawn)
    currentPlayer.saidUno = false
    currentPlayer.unoVulnerable = false

    const evt = makeEvent('stack-penalty', currentPlayer.name, {
      actorIndex: playerIdx,
      targetIndex: playerIdx,
      count: res.drawn.length,
    })
    const nextIdx = getNextPlayerIndex(playerIdx, state.direction, players.length, 1, players)

    return finalizeTurnStatus(
      {
        ...state,
        players,
        drawPile,
        discardPile,
        pendingDrawCount: 0,
        ...appendEvent(state, evt),
      },
      nextIdx
    )
  }

  if (state.config.rules.drawUntilPlayable) {
    const drawnCards: UnoCard[] = []
    let foundPlayable: UnoCard | null = null
    const maxAttempts = drawPile.length + Math.max(0, discardPile.length - 1)

    for (let i = 0; i < maxAttempts; i++) {
      const res = drawFromPile(drawPile, discardPile, 1, rng)
      drawPile = res.drawPile
      discardPile = res.discardPile
      if (res.drawn.length === 0) break
      const card = res.drawn[0]
      drawnCards.push(card)
      if (canPlayCard(card, topDiscard, state.activeColor, 0, state.config.rules.stacking)) {
        foundPlayable = card
        break
      }
    }

    currentPlayer.hand.push(...drawnCards)
    currentPlayer.saidUno = false
    currentPlayer.unoVulnerable = false

    const evt = makeEvent('draw', currentPlayer.name, {
      actorIndex: playerIdx,
      count: drawnCards.length,
    })

    if (foundPlayable && !currentPlayer.isAI) {
      return {
        ...state,
        players,
        drawPile,
        discardPile,
        status: 'drawn-decision',
        drawnPlayableCardId: foundPlayable.id,
        ...appendEvent(state, evt),
      }
    }

    if (foundPlayable && currentPlayer.isAI) {
      const intermediate: GameState = {
        ...state,
        players,
        drawPile,
        discardPile,
        ...appendEvent(state, evt),
      }
      const chosenColor =
        foundPlayable.color === 'wild'
          ? chooseBestColorForAI(currentPlayer.hand, state.config.difficulty, rng)
          : undefined
      return commitCardsPlay(intermediate, [foundPlayable], chosenColor, undefined, rng, false)
    }

    const nextIdx = getNextPlayerIndex(playerIdx, state.direction, players.length, 1, players)
    return finalizeTurnStatus(
      {
        ...state,
        players,
        drawPile,
        discardPile,
        ...appendEvent(state, evt),
      },
      nextIdx
    )
  }

  const res = drawFromPile(drawPile, discardPile, 1, rng)
  drawPile = res.drawPile
  discardPile = res.discardPile
  if (res.drawn.length === 0) {
    const nextIdx = getNextPlayerIndex(playerIdx, state.direction, players.length, 1, players)
    return finalizeTurnStatus({ ...state, drawPile, discardPile }, nextIdx)
  }

  const drawnCard = res.drawn[0]
  currentPlayer.hand.push(drawnCard)
  currentPlayer.saidUno = false
  currentPlayer.unoVulnerable = false
  const evt = makeEvent('draw', currentPlayer.name, {
    actorIndex: playerIdx,
    count: 1,
  })

  const isPlayable = canPlayCard(
    drawnCard,
    topDiscard,
    state.activeColor,
    0,
    state.config.rules.stacking
  )

  if (isPlayable) {
    if (!currentPlayer.isAI) {
      return {
        ...state,
        players,
        drawPile,
        discardPile,
        status: 'drawn-decision',
        drawnPlayableCardId: drawnCard.id,
        ...appendEvent(state, evt),
      }
    }
    const intermediate: GameState = {
      ...state,
      players,
      drawPile,
      discardPile,
      ...appendEvent(state, evt),
    }
    const chosenColor =
      drawnCard.color === 'wild'
        ? chooseBestColorForAI(currentPlayer.hand, state.config.difficulty, rng)
        : undefined
    return commitCardsPlay(intermediate, [drawnCard], chosenColor, undefined, rng, false)
  }

  const nextIdx = getNextPlayerIndex(playerIdx, state.direction, players.length, 1, players)
  return finalizeTurnStatus(
    {
      ...state,
      players,
      drawPile,
      discardPile,
      ...appendEvent(state, evt),
    },
    nextIdx
  )
}

export function keepDrawnCard(state: GameState): GameState {
  if (state.status !== 'drawn-decision') return state
  const nextIdx = getNextPlayerIndex(
    state.currentPlayerIndex,
    state.direction,
    state.players.length,
    1,
    state.players
  )
  return finalizeTurnStatus(
    {
      ...state,
      status: 'playing',
      drawnPlayableCardId: null,
    },
    nextIdx
  )
}

export function shoutUno(state: GameState, playerIndex: number): GameState {
  const player = state.players[playerIndex]
  if (!player || player.finishedRank !== null) return state
  if (player.hand.length > 2 || player.hand.length === 0) return state

  const players = state.players.map((p, idx) =>
    idx === playerIndex ? { ...p, saidUno: true, unoVulnerable: false } : p
  )
  const evt = makeEvent('uno', player.name, { actorIndex: playerIndex })

  return {
    ...state,
    players,
    ...appendEvent(state, evt),
  }
}

export function catchUnoFailure(
  state: GameState,
  catcherIndex: number,
  targetIndex: number,
  rng: () => number = Math.random
): GameState {
  const target = state.players[targetIndex]
  const catcher = state.players[catcherIndex]
  if (
    !target ||
    !catcher ||
    catcher.finishedRank !== null ||
    catcher.hand.length === 0 ||
    target.finishedRank !== null ||
    !target.unoVulnerable ||
    target.hand.length !== 1
  ) {
    return state
  }

  const players = state.players.map((p) => ({ ...p, hand: [...p.hand] }))
  const res = drawFromPile(state.drawPile, state.discardPile, 2, rng)
  players[targetIndex].hand.push(...res.drawn)
  players[targetIndex].saidUno = false
  players[targetIndex].unoVulnerable = false

  const evt = makeEvent('catch', catcher.name, {
    actorIndex: catcherIndex,
    targetName: target.name,
    targetIndex,
    count: res.drawn.length,
  })

  return {
    ...state,
    players,
    drawPile: res.drawPile,
    discardPile: res.discardPile,
    ...appendEvent(state, evt),
  }
}

export function confirmPassHandoff(state: GameState): GameState {
  if (state.status !== 'pass-handoff') return state
  return {
    ...state,
    status: 'playing',
  }
}

export function fastForwardRemainingAI(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  let sim = state
  let guard = 0
  while ((sim.status === 'playing' || sim.status === 'drawn-decision') && guard < 1500) {
    const actor = sim.players[sim.currentPlayerIndex]
    if (!actor.isAI) break
    const move = chooseAIMove(sim, rng)
    sim = move
      ? playCard(sim, move.card.id, move.chosenColor, undefined, rng)
      : drawCardsForCurrentPlayer(sim, rng)
    guard += 1
  }
  return sim
}

export function sanitizeStateForPeer(state: GameState, recipientIndex: number): GameState {
  return {
    ...state,
    drawPile: state.drawPile.map((_, idx) => ({
      id: `hidden-draw-${idx}`,
      color: 'wild',
      value: '0',
    })),
    players: state.players.map((p, idx) =>
      idx === recipientIndex
        ? p
        : {
            ...p,
            hand: p.hand.map((_, cIdx) => ({
              id: `hidden-${p.id}-${cIdx}`,
              color: 'wild',
              value: '0',
            })),
          }
    ),
  }
}

export function sortPlayerHand(state: GameState, playerIndex: number): GameState {
  const COLOR_ORDER: Record<string, number> = {
    red: 0,
    blue: 1,
    green: 2,
    yellow: 3,
    wild: 4,
  }
  const players = state.players.map((p, i) => {
    if (i !== playerIndex) return p
    const sorted = [...p.hand].sort((a, b) => {
      const colorDiff = COLOR_ORDER[a.color] - COLOR_ORDER[b.color]
      if (colorDiff !== 0) return colorDiff
      return a.value.localeCompare(b.value)
    })
    return { ...p, hand: sorted }
  })
  return { ...state, players }
}

export function chooseBestColorForAI(
  hand: UnoCard[],
  difficulty: AIDifficulty,
  rng: () => number = Math.random
): CardColor {
  if (difficulty === 'easy') {
    return CARD_COLORS[Math.floor(rng() * CARD_COLORS.length)]
  }

  const counts: Record<CardColor, number> = {
    red: 0,
    blue: 0,
    green: 0,
    yellow: 0,
  }

  for (const card of hand) {
    if (card.color !== 'wild') {
      counts[card.color] += difficulty === 'hard' ? getCardPoints(card) + 5 : 1
    }
  }

  let bestColor: CardColor = 'red'
  let bestScore = -1
  for (const color of CARD_COLORS) {
    if (counts[color] > bestScore) {
      bestScore = counts[color]
      bestColor = color
    }
  }
  return bestScore > 0 ? bestColor : CARD_COLORS[Math.floor(rng() * CARD_COLORS.length)]
}

export function chooseAIMove(
  state: GameState,
  rng: () => number = Math.random
): { card: UnoCard; pairIds?: [string, string]; chosenColor?: CardColor } | null {
  const playable = getPlayableCards(state)
  if (playable.length === 0) return null

  const difficulty = state.config.difficulty
  const player = state.players[state.currentPlayerIndex]

  if (difficulty === 'easy') {
    const card = playable[Math.floor(rng() * playable.length)]
    return {
      card,
      chosenColor: card.color === 'wild' ? chooseBestColorForAI(player.hand, difficulty, rng) : undefined,
    }
  }

  // Prefer playing a pair when available (sheds 2 cards at once!)
  const pairs = getPlayablePairs(state, state.currentPlayerIndex)
  if (pairs.length > 0 && (difficulty === 'hard' || rng() < 0.7)) {
    const chosenPair = pairs[0]
    const sample = player.hand.find((c) => c.id === chosenPair.cardIds[0])!
    const remainingHand = player.hand.filter(
      (c) => c.id !== chosenPair.cardIds[0] && c.id !== chosenPair.cardIds[1]
    )
    return {
      card: sample,
      pairIds: chosenPair.cardIds,
      chosenColor:
        sample.color === 'wild' ? chooseBestColorForAI(remainingHand, difficulty, rng) : undefined,
    }
  }

  const nextIdx = getNextPlayerIndex(
    state.currentPlayerIndex,
    state.direction,
    state.players.length,
    1,
    state.players
  )
  const nextPlayer = state.players[nextIdx]
  const nextIsDangerous = nextPlayer.hand.length <= 2

  const scored = playable.map((card) => {
    let score = getCardPoints(card)

    if (card.color === 'wild') {
      score -= difficulty === 'hard' ? 35 : 20
    } else {
      const sameColorCount = player.hand.filter((c) => c.color === card.color).length
      score += sameColorCount * 4
    }

    if (nextIsDangerous) {
      if (card.value === 'wild4') score += 80
      if (card.value === 'draw2') score += 70
      if (card.value === 'skip') score += 60
      if (card.value === 'reverse') {
        score += getActivePlayerCount(state.players) === 2 ? 60 : 40
      }
    }

    return { card, score }
  })

  scored.sort((a, b) => b.score - a.score)
  const chosen = scored[0].card
  const remainingHand = player.hand.filter((c) => c.id !== chosen.id)

  return {
    card: chosen,
    chosenColor:
      chosen.color === 'wild' ? chooseBestColorForAI(remainingHand, difficulty, rng) : undefined,
  }
}
