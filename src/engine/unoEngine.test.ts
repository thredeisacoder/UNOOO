import { describe, expect, it } from 'vitest'
import {
  canPlayCard,
  catchUnoFailure,
  chooseAIMove,
  confirmPassHandoff,
  createDeck,
  createInitialGameState,
  drawCardsForCurrentPlayer,
  getJumpInCards,
  getPlayablePairs,
  jumpInCard,
  playCard,
  playCardPair,
  resolveSwapTarget,
  resolveWildColor,
  sanitizeStateForPeer,
  shoutUno,
} from './unoEngine'
import type { GameConfig, UnoCard } from './types'

const baseConfig: GameConfig = {
  mode: 'ai',
  playerCount: 3,
  playerNames: ['Bạn', 'Bot 1', 'Bot 2'],
  difficulty: 'medium',
  speed: 'medium',
  finishMode: 'last-place',
  targetScore: 0,
  rules: {
    stacking: true,
    drawUntilPlayable: false,
    sevenZero: false,
    jumpIn: true,
    playPairs: true,
  },
}

describe('UNO Engine', () => {
  it('creates an official 108-card deck', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(108)
    expect(deck.filter((c) => c.value === '0')).toHaveLength(4)
    expect(deck.filter((c) => c.value === 'wild')).toHaveLength(4)
    expect(deck.filter((c) => c.value === 'wild4')).toHaveLength(4)
    expect(deck.filter((c) => c.value === 'skip')).toHaveLength(8)
    expect(deck.filter((c) => c.value === 'reverse')).toHaveLength(8)
    expect(deck.filter((c) => c.value === 'draw2')).toHaveLength(8)
  })

  it('deals 7 cards per player and never starts with Wild Draw Four', () => {
    const state = createInitialGameState(baseConfig)
    expect(state.players).toHaveLength(3)
    state.players.forEach((p, idx) => {
      if (idx === 0 && state.discardPile[0].value === 'draw2') {
        expect(p.hand.length).toBeGreaterThanOrEqual(7)
      } else {
        expect(p.hand).toHaveLength(7)
      }
    })
    expect(state.discardPile[0].value).not.toBe('wild4')
  })

  it('validates stacking rules for +2 and +4', () => {
    const topDraw2: UnoCard = { id: 't1', color: 'red', value: 'draw2' }
    const redFive: UnoCard = { id: 'c1', color: 'red', value: '5' }
    const blueDraw2: UnoCard = { id: 'c2', color: 'blue', value: 'draw2' }
    const wild4: UnoCard = { id: 'c3', color: 'wild', value: 'wild4' }

    expect(canPlayCard(redFive, topDraw2, 'red', 2, true)).toBe(false)
    expect(canPlayCard(blueDraw2, topDraw2, 'red', 2, true)).toBe(true)
    expect(canPlayCard(wild4, topDraw2, 'red', 2, true)).toBe(true)

    const topWild4: UnoCard = { id: 't2', color: 'wild', value: 'wild4' }
    expect(canPlayCard(blueDraw2, topWild4, 'blue', 4, true)).toBe(false)
    expect(canPlayCard(wild4, topWild4, 'blue', 4, true)).toBe(true)
  })

  it('treats Reverse as Skip in 2-player mode', () => {
    const twoPlayerState = createInitialGameState({
      ...baseConfig,
      playerCount: 2,
      playerNames: ['P1', 'P2'],
    })
    twoPlayerState.status = 'playing'
    twoPlayerState.currentPlayerIndex = 0
    twoPlayerState.activeColor = 'green'
    twoPlayerState.pendingDrawCount = 0
    twoPlayerState.discardPile = [{ id: 'top', color: 'green', value: '3' }]
    twoPlayerState.players[0].hand = [
      { id: 'rev', color: 'green', value: 'reverse' },
      { id: 'g9', color: 'green', value: '9' },
    ]

    const afterReverse = playCard(twoPlayerState, 'rev')
    expect(afterReverse.currentPlayerIndex).toBe(0)
  })

  it('marks player UNO vulnerable when dropping to 1 card without shouting and penalizes +2 when caught', () => {
    const state = createInitialGameState(baseConfig)
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.activeColor = 'blue'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top', color: 'blue', value: '4' }]
    state.players[0].hand = [
      { id: 'b7', color: 'blue', value: '7' },
      { id: 'b9', color: 'blue', value: '9' },
    ]

    const afterPlay = playCard(state, 'b7')
    expect(afterPlay.players[0].hand).toHaveLength(1)
    expect(afterPlay.players[0].unoVulnerable).toBe(true)

    const afterCatch = catchUnoFailure(afterPlay, 1, 0)
    expect(afterCatch.players[0].hand).toHaveLength(3)
    expect(afterCatch.players[0].unoVulnerable).toBe(false)
  })

  it('protects player from UNO catch if they shouted UNO beforehand', () => {
    const state = createInitialGameState(baseConfig)
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.activeColor = 'yellow'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top', color: 'yellow', value: '1' }]
    state.players[0].hand = [
      { id: 'y2', color: 'yellow', value: '2' },
      { id: 'y5', color: 'yellow', value: '5' },
    ]

    const shouted = shoutUno(state, 0)
    const afterPlay = playCard(shouted, 'y2')
    expect(afterPlay.players[0].unoVulnerable).toBe(false)
    expect(afterPlay.players[0].hand).toHaveLength(1)
  })

  it('recycles discard pile when draw pile runs out', () => {
    const state = createInitialGameState(baseConfig)
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.pendingDrawCount = 2
    state.drawPile = []
    state.discardPile = [
      { id: 'd1', color: 'red', value: '1' },
      { id: 'd2', color: 'blue', value: '2' },
      { id: 'd3', color: 'green', value: 'draw2' },
    ]
    const beforeCount = state.players[0].hand.length
    const afterDraw = drawCardsForCurrentPlayer(state)
    expect(afterDraw.players[0].hand).toHaveLength(beforeCount + 2)
    expect(afterDraw.discardPile).toHaveLength(1)
  })

  it('AI prefers offensive action cards when next player is near winning', () => {
    const state = createInitialGameState({ ...baseConfig, difficulty: 'hard' })
    state.status = 'playing'
    state.currentPlayerIndex = 1
    state.activeColor = 'red'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top', color: 'red', value: '5' }]
    state.players[2].hand = [{ id: 'last', color: 'red', value: '1' }]
    state.players[1].hand = [
      { id: 'r2', color: 'red', value: '2' },
      { id: 'rskip', color: 'red', value: 'skip' },
      { id: 'w4', color: 'wild', value: 'wild4' },
    ]

    const move = chooseAIMove(state)
    expect(move).not.toBeNull()
    expect(['skip', 'wild4']).toContain(move!.card.value)
  })

  it('handles Wild color resolution, 7-0 swap, and Pass & Play handoff', () => {
    const passConfig: GameConfig = {
      ...baseConfig,
      mode: 'pass-and-play',
      playerCount: 3,
      playerNames: ['An', 'Bình', 'Chi'],
      rules: { ...baseConfig.rules, sevenZero: true },
    }
    let state = createInitialGameState(passConfig)
    expect(state.status).toBe('pass-handoff')
    state = confirmPassHandoff(state)
    expect(state.status).toBe('playing')

    const actor = state.currentPlayerIndex
    state.activeColor = 'red'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'd-top', color: 'red', value: '5' }]
    state.players[actor].hand = [
      { id: 'w-card', color: 'wild', value: 'wild' },
      { id: 'r-7', color: 'red', value: '7' },
    ]

    state = playCard(state, 'w-card')
    expect(state.status).toBe('choosing-color')
    state = resolveWildColor(state, 'blue')
    expect(state.activeColor).toBe('blue')
    expect(state.status).toBe('pass-handoff')

    // Test 7-0 swap target selection
    state = confirmPassHandoff(state)
    const nextActor = state.currentPlayerIndex
    state.pendingDrawCount = 0
    state.activeColor = 'red'
    state.discardPile = [{ id: 'd-top2', color: 'red', value: '3' }]
    state.players[nextActor].hand = [
      { id: 'swap-7', color: 'red', value: '7' },
      { id: 'keep-1', color: 'blue', value: '1' },
    ]
    const targetIdx = (nextActor + 1) % 3
    const expectedTargetHandSize = state.players[targetIdx].hand.length
    state = playCard(state, 'swap-7')
    expect(state.status).toBe('choosing-swap')
    state = resolveSwapTarget(state, targetIdx)
    expect(state.players[nextActor].hand).toHaveLength(expectedTargetHandSize)
  })

  it('completes a full 4-player match simulation without errors', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 4,
      playerNames: ['P1', 'Bot1', 'Bot2', 'Bot3'],
    })

    let turns = 0
    while (
      (state.status === 'playing' || state.status === 'drawn-decision') &&
      turns < 500
    ) {
      if (state.status === 'drawn-decision' && state.drawnPlayableCardId) {
        const card = state.players[state.currentPlayerIndex].hand.find(
          (c) => c.id === state.drawnPlayableCardId
        )
        state = playCard(
          state,
          state.drawnPlayableCardId,
          card?.color === 'wild' ? 'red' : undefined
        )
      } else {
        const move = chooseAIMove(state)
        if (move) {
          state = playCard(state, move.card.id, move.chosenColor)
        } else {
          state = drawCardsForCurrentPlayer(state)
        }
      }
      turns += 1
    }

    expect(['round-over', 'match-over']).toContain(state.status)
    expect(state.winnerIndex).not.toBeNull()
  })

  it('supports up to 12 players with a 216-card double deck and sanitizes peer state', () => {
    const twelveState = createInitialGameState({
      ...baseConfig,
      mode: 'online',
      playerCount: 12,
      playerNames: Array.from({ length: 12 }, (_, i) => `Player ${i + 1}`),
    })

    expect(twelveState.players).toHaveLength(12)
    expect(twelveState.deckCount).toBe(2)
    const totalHandCards = twelveState.players.reduce((sum, p) => sum + p.hand.length, 0)
    expect(twelveState.drawPile.length + twelveState.discardPile.length + totalHandCards).toBe(216)

    // Mask opponents' cards for peer index 3
    const sanitized = sanitizeStateForPeer(twelveState, 3)
    expect(sanitized.players[3].hand).toEqual(twelveState.players[3].hand)
    expect(sanitized.players[0].hand).toHaveLength(twelveState.players[0].hand.length)
    expect(sanitized.players[0].hand[0].id).toMatch(/^hidden-/)

    // Run full 12-player AI simulation
    let sim = createInitialGameState({
      ...baseConfig,
      playerCount: 12,
      playerNames: Array.from({ length: 12 }, (_, i) => `P${i + 1}`),
    })
    let turns = 0
    while ((sim.status === 'playing' || sim.status === 'drawn-decision') && turns < 1200) {
      if (sim.status === 'drawn-decision' && sim.drawnPlayableCardId) {
        const card = sim.players[sim.currentPlayerIndex].hand.find(
          (c) => c.id === sim.drawnPlayableCardId
        )
        sim = playCard(sim, sim.drawnPlayableCardId, card?.color === 'wild' ? 'blue' : undefined)
      } else {
        const move = chooseAIMove(sim)
        sim = move
          ? playCard(sim, move.card.id, move.chosenColor)
          : drawCardsForCurrentPlayer(sim)
      }
      turns += 1
    }
    expect(['round-over', 'match-over']).toContain(sim.status)
  })

  it('chains +2 -> +2 -> +4 stacking and applies full penalty to victim', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 4,
      playerNames: ['P1', 'P2', 'P3', 'P4'],
      targetScore: 500,
    })
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.activeColor = 'red'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top', color: 'red', value: '5' }]
    state.players[0].hand = [
      { id: 'p0-d2', color: 'red', value: 'draw2' },
      { id: 'p0-k', color: 'blue', value: '1' },
    ]
    state.players[1].hand = [
      { id: 'p1-d2', color: 'green', value: 'draw2' },
      { id: 'p1-k', color: 'blue', value: '2' },
    ]
    state.players[2].hand = [
      { id: 'p2-w4', color: 'wild', value: 'wild4' },
      { id: 'p2-k', color: 'yellow', value: '3' },
    ]
    state.players[3].hand = [{ id: 'p3-k', color: 'yellow', value: '4' }]

    state = playCard(state, 'p0-d2')
    expect(state.pendingDrawCount).toBe(2)
    expect(state.lastEvent?.targetIndex).toBeUndefined()

    state = playCard(state, 'p1-d2')
    expect(state.pendingDrawCount).toBe(4)

    state = playCard(state, 'p2-w4')
    expect(state.status).toBe('choosing-color')
    state = resolveWildColor(state, 'yellow')
    expect(state.pendingDrawCount).toBe(8)
    expect(state.currentPlayerIndex).toBe(3)

    // P4 cannot stack and takes 8 penalty cards
    const p4Before = state.players[3].hand.length
    state = drawCardsForCurrentPlayer(state)
    expect(state.players[3].hand).toHaveLength(p4Before + 8)
    expect(state.pendingDrawCount).toBe(0)
    expect(state.lastEvent?.kind).toBe('stack-penalty')
    expect(state.lastEvent?.targetIndex).toBe(3)
  })

  it('continues playing after 1st player finishes to determine last place (loser)', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 3,
      playerNames: ['An', 'Bình', 'Chi'],
      finishMode: 'last-place',
    })
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.activeColor = 'blue'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top', color: 'blue', value: '5' }]
    state.players[0].hand = [{ id: 'an-last', color: 'blue', value: '8' }]
    state.players[1].hand = [{ id: 'binh-last', color: 'blue', value: '9' }]
    state.players[2].hand = [
      { id: 'chi-1', color: 'red', value: '1' },
      { id: 'chi-2', color: 'green', value: '2' },
    ]

    // An empties hand -> rank #1, game keeps going!
    state = playCard(state, 'an-last')
    expect(state.players[0].finishedRank).toBe(1)
    expect(state.status).toBe('playing')
    expect(state.currentPlayerIndex).toBe(1)
    expect(state.lastEvent?.kind).toBe('rank-out')

    // Bình empties hand -> rank #2, only Chi remains -> Chi is Last Place (loser)!
    state = playCard(state, 'binh-last')
    expect(state.players[1].finishedRank).toBe(2)
    expect(state.players[2].finishedRank).toBe(3)
    expect(state.winnerIndex).toBe(0)
    expect(state.loserIndex).toBe(2)
    expect(state.finishOrder).toEqual([0, 1, 2])
    expect(state.status).toBe('match-over')
  })

  it('allows Jump-In only with exact color and value match out of turn', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 4,
      playerNames: ['P1', 'P2', 'P3', 'P4'],
    })
    state.status = 'playing'
    state.direction = 1
    state.currentPlayerIndex = 1 // P2's turn
    state.activeColor = 'yellow'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top-y5', color: 'yellow', value: '5' }]

    // P4 holds Yellow 5 (exact match) and Red 5 (wrong color)
    state.players[3].hand = [
      { id: 'p4-y5', color: 'yellow', value: '5' },
      { id: 'p4-r5', color: 'red', value: '5' },
    ]

    const jumpable = getJumpInCards(state, 3)
    expect(jumpable.map((c) => c.id)).toEqual(['p4-y5'])

    // Wrong color cannot jump in
    const badJump = jumpInCard(state, 3, 'p4-r5')
    expect(badJump).toBe(state)

    // Exact match steals turn, plays card, and advances to P1 (index 0)
    state = jumpInCard(state, 3, 'p4-y5')
    expect(state.lastEvent?.kind).toBe('jump-in')
    expect(state.lastEvent?.actorIndex).toBe(3)
    expect(state.players[3].hand).toHaveLength(1)
    expect(state.currentPlayerIndex).toBe(0)
  })

  it('allows playing identical pairs (same color & value) in one turn', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 3,
      playerNames: ['P1', 'P2', 'P3'],
    })
    state.status = 'playing'
    state.currentPlayerIndex = 0
    state.activeColor = 'blue'
    state.pendingDrawCount = 0
    state.discardPile = [{ id: 'top-b1', color: 'blue', value: '1' }]
    state.players[0].hand = [
      { id: 'b-d2-a', color: 'blue', value: 'draw2' },
      { id: 'b-d2-b', color: 'blue', value: 'draw2' },
      { id: 'g-9', color: 'green', value: '9' },
    ]

    const pairs = getPlayablePairs(state, 0)
    expect(pairs).toHaveLength(1)
    expect(pairs[0].cardIds).toEqual(['b-d2-a', 'b-d2-b'])

    state = playCardPair(state, pairs[0].cardIds)
    expect(state.players[0].hand).toHaveLength(1)
    expect(state.pendingDrawCount).toBe(4) // +2 pair stacks +4!
    expect(state.lastEvent?.kind).toBe('pair')
    expect(state.currentPlayerIndex).toBe(1)
  })

  it('prevents finished players (winners) from catching UNO on active players', () => {
    let state = createInitialGameState({
      ...baseConfig,
      playerCount: 3,
      playerNames: ['Winner', 'Active', 'Third'],
    })
    state.status = 'playing'
    state.players[0].hand = []
    state.players[0].finishedRank = 1
    state.players[1].hand = [{ id: 'a1', color: 'red', value: '5' }]
    state.players[1].unoVulnerable = true
    state.players[2].hand = [
      { id: 't1', color: 'blue', value: '2' },
      { id: 't2', color: 'green', value: '3' },
    ]

    // Finished player 0 cannot catch player 1
    const afterWinnerAttempt = catchUnoFailure(state, 0, 1)
    expect(afterWinnerAttempt.players[1].hand).toHaveLength(1)
    expect(afterWinnerAttempt.players[1].unoVulnerable).toBe(true)

    // Active player 2 CAN catch player 1
    const afterActiveCatch = catchUnoFailure(state, 2, 1)
    expect(afterActiveCatch.players[1].hand).toHaveLength(3)
    expect(afterActiveCatch.players[1].unoVulnerable).toBe(false)
  })
})
