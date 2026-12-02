import { useCallback, useEffect, useRef, useState } from 'react'
import type Peer from 'peerjs'
import type { DataConnection } from 'peerjs'
import { GameBoard, type SeatEmote } from './components/GameBoard'
import { LobbyScreen } from './components/LobbyScreen'
import {
  ColorPickerModal,
  PassHandoffOverlay,
  RulesModal,
  SwapTargetModal,
  VictoryModal,
} from './components/Modals'
import { OnlineWaitingRoom } from './components/OnlineWaitingRoom'
import {
  AI_PROFILES,
  CARD_COLORS,
  MAX_PLAYERS,
  catchUnoFailure,
  chooseAIMove,
  confirmPassHandoff,
  createInitialGameState,
  drawCardsForCurrentPlayer,
  fastForwardRemainingAI,
  getJumpInCards,
  getPlayableCards,
  jumpInCard,
  keepDrawnCard,
  playCard,
  playCardPair,
  resolveSwapTarget,
  resolveWildColor,
  sanitizeStateForPeer,
  shoutUno,
  sortPlayerHand,
} from './engine/unoEngine'
import type { CardColor, GameConfig, GameSpeed, GameState } from './engine/types'
import { TEXT, type Lang } from './i18n/translations'
import {
  PEER_PREFIX,
  createGuestPeer,
  createHostPeer,
  generateRoomCode,
  getOrCreateClientToken,
  normalizeRoomCode,
  sendSafe,
  type ChatMessage,
  type ClientToHostMessage,
  type HostToClientMessage,
  type PlayerAction,
  type RoomMember,
  type RoomSnapshot,
} from './network/onlineRoom'
import { sound } from './utils/sound'

const DEFAULT_CONFIG: GameConfig = {
  mode: 'ai',
  playerCount: 4,
  playerNames: [
    'Bạn',
    ...AI_PROFILES.map((p) => p.name),
  ],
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

const SPEED_DELAY_MS: Record<GameSpeed, { base: number; actionExtra: number }> = {
  slow: { base: 1650, actionExtra: 750 },
  medium: { base: 1150, actionExtra: 550 },
  fast: { base: 650, actionExtra: 300 },
}

const SPEED_CYCLE: GameSpeed[] = ['slow', 'medium', 'fast']

function playSoundForState(next: GameState) {
  const kind = next.lastEvent?.kind
  if (!kind) return
  if (kind === 'win') {
    sound.win()
  } else if (kind === 'uno') {
    sound.unoShout()
  } else if (kind === 'catch' || kind === 'stack-penalty') {
    sound.penalty()
  } else if (
    kind === 'skip' ||
    kind === 'reverse' ||
    kind === 'draw2' ||
    kind === 'wild4' ||
    kind === 'wild' ||
    kind === 'jump-in' ||
    kind === 'pair' ||
    kind === 'rank-out'
  ) {
    sound.actionCard()
  } else if (kind === 'draw') {
    sound.drawCard()
  } else {
    sound.playCard()
  }
}

export function App() {
  const [lang, setLang] = useState<Lang>('vi')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [showRules, setShowRules] = useState(false)
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG)
  const [myAvatar, setMyAvatar] = useState('😎')
  const [joinCode, setJoinCode] = useState('')
  const [onlineBusy, setOnlineBusy] = useState(false)
  const [onlineError, setOnlineError] = useState<string | null>(null)

  const [gameState, setGameState] = useState<GameState | null>(null)
  const [activeEmotes, setActiveEmotes] = useState<SeatEmote[]>([])
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])

  // Online Room state
  const [roomSnapshot, setRoomSnapshot] = useState<RoomSnapshot | null>(null)
  const [myMemberId, setMyMemberId] = useState<string>('host')
  const [isOnlineHost, setIsOnlineHost] = useState(false)
  const [guestViewerIndex, setGuestViewerIndex] = useState<number>(0)

  const peerRef = useRef<Peer | null>(null)
  const hostConnectionsRef = useRef<Map<string, DataConnection>>(new Map())
  const guestConnRef = useRef<DataConnection | null>(null)
  const roomRef = useRef<RoomSnapshot | null>(null)
  const stateRef = useRef<GameState | null>(null)
  const chatRef = useRef<ChatMessage[]>([])
  const clientTokenRef = useRef<string>(getOrCreateClientToken())
  const intentionalLeaveRef = useRef<boolean>(false)

  useEffect(() => {
    roomRef.current = roomSnapshot
  }, [roomSnapshot])

  useEffect(() => {
    stateRef.current = gameState
  }, [gameState])

  useEffect(() => {
    chatRef.current = chatMessages
  }, [chatMessages])

  // Check ?room=XXXXXX in URL on first load
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const code = normalizeRoomCode(params.get('room') ?? '')
    if (code.length === 6) {
      setJoinCode(code)
      setConfig((prev) => ({ ...prev, mode: 'online' }))
    }
  }, [])

  const triggerEmote = useCallback((seatIndex: number, emoji: string, id?: string) => {
    const emoteId = id ?? `em-${Date.now()}-${Math.random()}`
    setActiveEmotes((prev) => [...prev.filter((e) => e.seatIndex !== seatIndex), { seatIndex, emoji, id: emoteId }])
    window.setTimeout(() => {
      setActiveEmotes((prev) => prev.filter((e) => e.id !== emoteId))
    }, 1800)
  }, [])

  const cleanupNetwork = useCallback(() => {
    hostConnectionsRef.current.forEach((conn) => {
      try {
        conn.close()
      } catch {
        // ignore
      }
    })
    hostConnectionsRef.current.clear()
    if (guestConnRef.current) {
      try {
        guestConnRef.current.close()
      } catch {
        // ignore
      }
      guestConnRef.current = null
    }
    if (peerRef.current) {
      try {
        peerRef.current.destroy()
      } catch {
        // ignore
      }
      peerRef.current = null
    }
    setRoomSnapshot(null)
    setIsOnlineHost(false)
    setOnlineBusy(false)
  }, [])

  const appendAndBroadcastChat = useCallback((message: ChatMessage) => {
    setChatMessages((prev) => {
      if (prev.some((m) => m.id === message.id)) return prev
      return [...prev.slice(-49), message]
    })
    hostConnectionsRef.current.forEach((conn) => {
      sendSafe(conn, {
        type: 'CHAT_EVENT',
        message,
      })
    })
  }, [])

  useEffect(() => {
    return () => {
      cleanupNetwork()
    }
  }, [cleanupNetwork])

  // Broadcast room snapshot or sanitized game state to all connected peers
  const broadcastRoomSnapshot = useCallback((snapshot: RoomSnapshot) => {
    roomRef.current = snapshot
    setRoomSnapshot(snapshot)
    snapshot.members.forEach((m) => {
      if (m.peerId && !m.isHost && !m.isAI) {
        const conn = hostConnectionsRef.current.get(m.peerId)
        sendSafe(conn, { type: 'ROOM_SYNC', snapshot, yourMemberId: m.id })
      }
    })
  }, [])

  const broadcastGameState = useCallback((nextState: GameState) => {
    stateRef.current = nextState
    setGameState(nextState)
    nextState.players.forEach((player, idx) => {
      if (player.peerId && idx !== 0 && !player.isAI) {
        const conn = hostConnectionsRef.current.get(player.peerId)
        sendSafe(conn, {
          type: 'STATE_SYNC',
          state: sanitizeStateForPeer(nextState, idx),
          yourIndex: idx,
        })
      }
    })
  }, [])

  const applyHostAction = useCallback(
    (playerIndex: number, action: PlayerAction) => {
      const prev = stateRef.current
      if (!prev) return

      let next = prev
      const isActor = prev.currentPlayerIndex === playerIndex

      switch (action.kind) {
        case 'PLAY_CARD':
          if (isActor) next = playCard(prev, action.cardId)
          break
        case 'PLAY_PAIR':
          if (isActor) next = playCardPair(prev, action.cardIds)
          break
        case 'JUMP_IN':
          next = jumpInCard(prev, playerIndex, action.cardId)
          break
        case 'DRAW_CARD':
          if (isActor) next = drawCardsForCurrentPlayer(prev)
          break
        case 'KEEP_DRAWN':
          if (isActor) next = keepDrawnCard(prev)
          break
        case 'PICK_WILD_COLOR':
          if (isActor) next = resolveWildColor(prev, action.color)
          break
        case 'PICK_SWAP_TARGET':
          if (isActor) next = resolveSwapTarget(prev, action.targetIndex)
          break
        case 'SHOUT_UNO':
          next = shoutUno(prev, playerIndex)
          break
        case 'CATCH_UNO':
          next = catchUnoFailure(prev, playerIndex, action.targetIndex)
          break
        case 'SORT_HAND':
          next = sortPlayerHand(prev, playerIndex)
          break
      }

      if (next !== prev) {
        if (action.kind !== 'SORT_HAND') {
          playSoundForState(next)
        }
        if (roomRef.current) {
          broadcastGameState(next)
        } else {
          setGameState(next)
        }
      }
    },
    [broadcastGameState]
  )

  const handleHostIncomingMessage = useCallback(
    (conn: DataConnection, msg: ClientToHostMessage) => {
      const peerId = conn.peer
      const t = TEXT[lang]

      if (msg.type === 'JOIN') {
        const snap = roomRef.current
        if (!snap) return
        const cleanName = msg.name.trim() || `Player ${snap.members.length + 1}`

        // Allow disconnected players to reclaim their exact seat mid-game!
        if (snap.inGame) {
          const activeState = stateRef.current
          if (activeState) {
            const reclaimIdx = activeState.players.findIndex(
              (p, idx) =>
                idx !== 0 &&
                ((p.clientToken && p.clientToken === msg.clientToken) ||
                  (p.connected === false && p.name === cleanName))
            )

            if (reclaimIdx !== -1) {
              const reclaimedPlayers = activeState.players.map((p, idx) =>
                idx === reclaimIdx
                  ? {
                      ...p,
                      isAI: false,
                      connected: true,
                      peerId,
                      clientToken: msg.clientToken,
                      avatar: msg.avatar || p.avatar,
                    }
                  : p
              )
              const updatedSnap: RoomSnapshot = {
                ...snap,
                members: snap.members.map((m) =>
                  m.id === reclaimedPlayers[reclaimIdx].id
                    ? { ...m, peerId, clientToken: msg.clientToken, connected: true, isAI: false }
                    : m
                ),
              }
              roomRef.current = updatedSnap
              setRoomSnapshot(updatedSnap)

              const nextState = { ...activeState, players: reclaimedPlayers }
              broadcastGameState(nextState)
              sendSafe(conn, {
                type: 'STATE_SYNC',
                state: sanitizeStateForPeer(nextState, reclaimIdx),
                yourIndex: reclaimIdx,
              })
              if (chatRef.current.length > 0) {
                sendSafe(conn, { type: 'CHAT_HISTORY', messages: chatRef.current.slice(-30) })
              }
              return
            }
          }

          sendSafe(conn, { type: 'ERROR', message: t.errAlreadyStarted })
          conn.close()
          return
        }

        const existingByTokenOrPeer = snap.members.find(
          (m) => m.peerId === peerId || (m.clientToken && m.clientToken === msg.clientToken)
        )
        if (existingByTokenOrPeer) {
          const updated: RoomSnapshot = {
            ...snap,
            members: snap.members.map((m) =>
              m.id === existingByTokenOrPeer.id
                ? {
                    ...m,
                    peerId,
                    name: cleanName,
                    avatar: msg.avatar || m.avatar,
                    connected: true,
                  }
                : m
            ),
          }
          broadcastRoomSnapshot(updated)
          return
        }

        if (snap.members.length >= MAX_PLAYERS) {
          sendSafe(conn, { type: 'ERROR', message: t.errRoomFull })
          conn.close()
          return
        }

        const newMember: RoomMember = {
          id: `peer-${msg.clientToken || peerId}`,
          peerId,
          clientToken: msg.clientToken,
          name: cleanName,
          avatar: msg.avatar || '🎮',
          isHost: false,
          isAI: false,
          connected: true,
        }
        const updated: RoomSnapshot = {
          ...snap,
          members: [...snap.members, newMember],
        }
        broadcastRoomSnapshot(updated)
        if (chatRef.current.length > 0) {
          sendSafe(conn, { type: 'CHAT_HISTORY', messages: chatRef.current.slice(-30) })
        }
        return
      }

      if (msg.type === 'ACTION') {
        const state = stateRef.current
        if (!state) return
        const idx = state.players.findIndex((p) => p.peerId === peerId)
        if (idx !== -1) {
          applyHostAction(idx, msg.action)
        }
        return
      }

      if (msg.type === 'EMOTE') {
        const state = stateRef.current
        if (!state) return
        const idx = state.players.findIndex((p) => p.peerId === peerId)
        if (idx === -1) return
        const emoteId = `em-${Date.now()}-${Math.random()}`
        triggerEmote(idx, msg.emoji, emoteId)
        state.players.forEach((p, pIdx) => {
          if (p.peerId && pIdx !== 0 && !p.isAI) {
            sendSafe(hostConnectionsRef.current.get(p.peerId), {
              type: 'EMOTE_EVENT',
              seatIndex: idx,
              emoji: msg.emoji,
              id: emoteId,
            })
          }
        })
        return
      }

      if (msg.type === 'CHAT') {
        const cleanText = msg.text.trim().slice(0, 140)
        if (!cleanText) return
        const activeState = stateRef.current
        const snap = roomRef.current
        const seatIdx = activeState ? activeState.players.findIndex((p) => p.peerId === peerId) : -1
        const member = snap?.members.find((m) => m.peerId === peerId)
        const sender = seatIdx !== -1 && activeState ? activeState.players[seatIdx] : member
        appendAndBroadcastChat({
          id: msg.id || `chat-${Date.now()}-${Math.random()}`,
          senderName: sender?.name || (lang === 'vi' ? 'Người chơi' : 'Player'),
          senderAvatar: sender?.avatar || '🎮',
          seatIndex: seatIdx !== -1 ? seatIdx : undefined,
          text: cleanText,
          timestamp: Date.now(),
        })
        return
      }

      if (msg.type === 'LEAVE') {
        conn.close()
      }
    },
    [lang, applyHostAction, broadcastRoomSnapshot, broadcastGameState, triggerEmote, appendAndBroadcastChat]
  )

  const handleHostMessageRef = useRef(handleHostIncomingMessage)
  useEffect(() => {
    handleHostMessageRef.current = handleHostIncomingMessage
  }, [handleHostIncomingMessage])

  const handleCreateOnlineRoom = () => {
    cleanupNetwork()
    setOnlineBusy(true)
    setOnlineError(null)

    const tryOpenHost = (attempt = 0) => {
      const code = generateRoomCode()
      const peer = createHostPeer(code)
      peerRef.current = peer

      peer.on('open', () => {
        setOnlineBusy(false)
        setIsOnlineHost(true)
        setMyMemberId('host')
        const hostName = config.playerNames[0]?.trim() || (lang === 'vi' ? 'Chủ phòng' : 'Host')
        const snapshot: RoomSnapshot = {
          roomCode: code,
          config: { ...config, mode: 'online' },
          inGame: false,
          members: [
            {
              id: 'host',
              name: hostName,
              avatar: myAvatar,
              isHost: true,
              isAI: false,
              connected: true,
            },
          ],
        }
        broadcastRoomSnapshot(snapshot)
      })

      peer.on('connection', (conn) => {
        hostConnectionsRef.current.set(conn.peer, conn)
        conn.on('data', (raw) => {
          handleHostMessageRef.current(conn, raw as ClientToHostMessage)
        })
        conn.on('close', () => {
          hostConnectionsRef.current.delete(conn.peer)
          const snap = roomRef.current
          if (snap && !snap.inGame) {
            broadcastRoomSnapshot({
              ...snap,
              members: snap.members.filter((m) => m.peerId !== conn.peer),
            })
          }
          // If in game, temporarily switch disconnected guest to AI while preserving their name & token for rejoin
          const activeState = stateRef.current
          if (activeState) {
            const idx = activeState.players.findIndex((p) => p.peerId === conn.peer)
            if (idx !== -1 && !activeState.players[idx].isAI) {
              const updatedPlayers = activeState.players.map((p, i) =>
                i === idx ? { ...p, isAI: true, connected: false } : p
              )
              broadcastGameState({ ...activeState, players: updatedPlayers })
            }
          }
        })
      })

      peer.on('disconnected', () => {
        if (!peer.destroyed) {
          try {
            peer.reconnect()
          } catch {
            // ignore
          }
        }
      })

      peer.on('error', (err) => {
        if (err.type === 'unavailable-id' && attempt < 3) {
          peer.destroy()
          tryOpenHost(attempt + 1)
          return
        }
        setOnlineBusy(false)
        setOnlineError(err.message || 'Connection error')
        cleanupNetwork()
      })
    }

    tryOpenHost()
  }

  const handleJoinOnlineRoom = () => {
    const code = normalizeRoomCode(joinCode)
    if (code.length < 6) {
      setOnlineError(TEXT[lang].errInvalidCode)
      return
    }
    intentionalLeaveRef.current = false
    cleanupNetwork()
    setOnlineBusy(true)
    setOnlineError(null)

    const peer = createGuestPeer()
    peerRef.current = peer

    peer.on('disconnected', () => {
      if (!peer.destroyed) {
        try {
          peer.reconnect()
        } catch {
          // ignore
        }
      }
    })

    peer.on('open', () => {
      const conn = peer.connect(`${PEER_PREFIX}${code}`, { reliable: true })
      guestConnRef.current = conn

      conn.on('open', () => {
        const name = config.playerNames[0]?.trim() || (lang === 'vi' ? 'Khách' : 'Guest')
        sendSafe(conn, {
          type: 'JOIN',
          name,
          avatar: myAvatar,
          clientToken: clientTokenRef.current,
        })
      })

      conn.on('data', (raw) => {
        const msg = raw as HostToClientMessage
        if (msg.type === 'ERROR') {
          setOnlineError(msg.message)
          cleanupNetwork()
          return
        }
        if (msg.type === 'ROOM_SYNC') {
          setOnlineBusy(false)
          setIsOnlineHost(false)
          setMyMemberId(msg.yourMemberId)
          setRoomSnapshot(msg.snapshot)
          setGameState(null)
          return
        }
        if (msg.type === 'STATE_SYNC') {
          setOnlineBusy(false)
          setIsOnlineHost(false)
          setRoomSnapshot((prev) =>
            prev ?? {
              roomCode: code,
              members: [],
              config: msg.state.config,
              inGame: true,
            }
          )
          setGuestViewerIndex(msg.yourIndex)
          setGameState((prev) => {
            if (prev?.lastEvent?.id !== msg.state.lastEvent?.id) {
              playSoundForState(msg.state)
            }
            return msg.state
          })
          return
        }
        if (msg.type === 'EMOTE_EVENT') {
          triggerEmote(msg.seatIndex, msg.emoji, msg.id)
          return
        }
        if (msg.type === 'CHAT_EVENT') {
          setChatMessages((prev) => {
            if (prev.some((m) => m.id === msg.message.id)) return prev
            return [...prev.slice(-49), msg.message]
          })
          return
        }
        if (msg.type === 'CHAT_HISTORY') {
          setChatMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id))
            const merged = [...prev, ...msg.messages.filter((m) => !seen.has(m.id))]
            return merged.slice(-50)
          })
        }
      })

      conn.on('close', () => {
        if (!intentionalLeaveRef.current && roomRef.current) {
          setJoinCode(code)
          setConfig((prev) => ({ ...prev, mode: 'online' }))
          setOnlineError(TEXT[lang].reconnectingInfo)
        }
        cleanupNetwork()
        setGameState(null)
      })
    })

    peer.on('error', (err) => {
      setOnlineBusy(false)
      setOnlineError(
        err.type === 'peer-unavailable' ? TEXT[lang].errRoomNotFound : err.message || 'Error'
      )
      cleanupNetwork()
    })
  }

  const handleAddBotToRoom = () => {
    if (!roomSnapshot || !isOnlineHost || roomSnapshot.members.length >= MAX_PLAYERS) return
    const botIdx = roomSnapshot.members.filter((m) => m.isAI).length
    const profile = AI_PROFILES[botIdx % AI_PROFILES.length]
    const botMember: RoomMember = {
      id: `bot-${Date.now()}-${botIdx}`,
      name: profile.name,
      avatar: profile.avatar,
      isHost: false,
      isAI: true,
      connected: true,
    }
    broadcastRoomSnapshot({
      ...roomSnapshot,
      members: [...roomSnapshot.members, botMember],
    })
  }

  const handleRemoveRoomMember = (memberId: string) => {
    if (!roomSnapshot || !isOnlineHost) return
    const target = roomSnapshot.members.find((m) => m.id === memberId)
    if (target?.peerId) {
      hostConnectionsRef.current.get(target.peerId)?.close()
    }
    broadcastRoomSnapshot({
      ...roomSnapshot,
      members: roomSnapshot.members.filter((m) => m.id !== memberId),
    })
  }

  const startOnlineMatch = (existingScores?: number[], roundNumber = 1) => {
    if (!roomSnapshot || !isOnlineHost || roomSnapshot.members.length < 2) return
    const updatedSnap: RoomSnapshot = { ...roomSnapshot, inGame: true }
    broadcastRoomSnapshot(updatedSnap)

    const initial = createInitialGameState(
      { ...config, mode: 'online', playerCount: updatedSnap.members.length },
      existingScores,
      roundNumber,
      Math.random,
      updatedSnap.members.map((m) => ({
        id: m.id,
        name: m.name,
        avatar: m.avatar,
        isAI: m.isAI,
        peerId: m.peerId,
        clientToken: m.clientToken,
        connected: m.connected,
      }))
    )
    sound.playCard()
    broadcastGameState(initial)
  }

  const startLocalGame = useCallback(
    (existingScores?: number[], roundNumber = 1) => {
      const state = createInitialGameState(config, existingScores, roundNumber)
      setGameState(state)
      sound.playCard()
    },
    [config]
  )

  const dispatchAction = useCallback(
    (action: PlayerAction) => {
      if (roomSnapshot && !isOnlineHost) {
        if (action.kind === 'SORT_HAND') {
          setGameState((prev) => (prev ? sortPlayerHand(prev, guestViewerIndex) : prev))
        } else {
          sendSafe(guestConnRef.current ?? undefined, { type: 'ACTION', action })
        }
        return
      }
      const state = stateRef.current
      if (!state) return
      const localIndex =
        roomSnapshot && isOnlineHost
          ? 0
          : state.config.mode === 'ai'
            ? 0
            : state.currentPlayerIndex
      applyHostAction(localIndex, action)
    },
    [roomSnapshot, isOnlineHost, guestViewerIndex, applyHostAction]
  )

  const handleSendEmote = (emoji: string) => {
    if (roomSnapshot && !isOnlineHost) {
      sendSafe(guestConnRef.current ?? undefined, { type: 'EMOTE', emoji })
      return
    }
    const state = stateRef.current
    if (!state) return
    const seatIdx = roomSnapshot ? 0 : state.config.mode === 'ai' ? 0 : state.currentPlayerIndex
    const emoteId = `em-${Date.now()}-${Math.random()}`
    triggerEmote(seatIdx, emoji, emoteId)
    if (roomSnapshot && isOnlineHost) {
      state.players.forEach((p, idx) => {
        if (p.peerId && idx !== 0 && !p.isAI) {
          sendSafe(hostConnectionsRef.current.get(p.peerId), {
            type: 'EMOTE_EVENT',
            seatIndex: seatIdx,
            emoji,
            id: emoteId,
          })
        }
      })
    }
  }

  const handleCycleSpeed = () => {
    const currentSpeed = gameState?.config.speed ?? config.speed
    const nextSpeed = SPEED_CYCLE[(SPEED_CYCLE.indexOf(currentSpeed) + 1) % SPEED_CYCLE.length]
    setConfig((prev) => ({ ...prev, speed: nextSpeed }))
    if (gameState) {
      const nextState = { ...gameState, config: { ...gameState.config, speed: nextSpeed } }
      if (roomSnapshot && isOnlineHost) {
        broadcastGameState(nextState)
      } else {
        setGameState(nextState)
      }
    }
  }

  const handleSendChat = (text: string) => {
    const cleanText = text.trim().slice(0, 140)
    if (!cleanText) return
    const msgId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`

    if (roomSnapshot && !isOnlineHost) {
      const state = stateRef.current
      const myPlayer = state?.players[guestViewerIndex]
      const myMember = roomSnapshot.members.find((m) => m.id === myMemberId)
      const optimisticMsg: ChatMessage = {
        id: msgId,
        senderName:
          myPlayer?.name || myMember?.name || config.playerNames[0]?.trim() || 'Guest',
        senderAvatar: myPlayer?.avatar || myMember?.avatar || myAvatar,
        seatIndex: state ? guestViewerIndex : undefined,
        text: cleanText,
        timestamp: Date.now(),
      }
      setChatMessages((prev) => [...prev.slice(-49), optimisticMsg])
      sendSafe(guestConnRef.current ?? undefined, { type: 'CHAT', id: msgId, text: cleanText })
      return
    }
    const state = stateRef.current
    const seatIdx = state
      ? roomSnapshot
        ? 0
        : state.config.mode === 'ai'
          ? 0
          : state.currentPlayerIndex
      : undefined
    const sender =
      seatIdx !== undefined && state
        ? state.players[seatIdx]
        : roomSnapshot?.members.find((m) => m.id === myMemberId)
    const msg: ChatMessage = {
      id: msgId,
      senderName: sender?.name || (config.playerNames[0]?.trim() || 'You'),
      senderAvatar: sender?.avatar || myAvatar,
      seatIndex: seatIdx,
      text: cleanText,
      timestamp: Date.now(),
    }
    if (roomSnapshot && isOnlineHost) {
      appendAndBroadcastChat(msg)
    } else {
      setChatMessages((prev) => [...prev.slice(-49), msg])
    }
  }

  // AI Jump-In (when Jump-In rule is enabled, an AI holding an exact match can steal turn!)
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing') return
    if (!gameState.config.rules.jumpIn) return
    if (roomSnapshot && !isOnlineHost) return

    const jumpProb =
      gameState.config.difficulty === 'hard'
        ? 0.6
        : gameState.config.difficulty === 'medium'
          ? 0.35
          : 0.15

    const candidate = gameState.players
      .map((p, idx) => ({
        idx,
        p,
        matches: p.isAI ? getJumpInCards(gameState, idx) : [],
      }))
      .find((entry) => entry.matches.length > 0)

    if (!candidate) return
    if (Math.random() > jumpProb) return

    const timer = window.setTimeout(() => {
      const prev = stateRef.current
      if (!prev || prev.status !== 'playing') return
      const freshMatches = getJumpInCards(prev, candidate.idx)
      if (freshMatches.length === 0) return
      const jumped = jumpInCard(prev, candidate.idx, freshMatches[0].id)
      if (jumped !== prev) {
        playSoundForState(jumped)
        if (roomRef.current && isOnlineHost) {
          broadcastGameState(jumped)
        } else {
          setGameState(jumped)
        }
      }
    }, 700)

    return () => window.clearTimeout(timer)
  }, [gameState, roomSnapshot, isOnlineHost, broadcastGameState])

  // AI Turn Loop (runs locally or on Online Host)
  useEffect(() => {
    if (!gameState || gameState.status !== 'playing') return
    if (roomSnapshot && !isOnlineHost) return

    const current = gameState.players[gameState.currentPlayerIndex]
    if (!current.isAI) return

    const timing = SPEED_DELAY_MS[gameState.config.speed]
    const lastKind = gameState.lastEvent?.kind
    const isActionPause =
      lastKind === 'skip' ||
      lastKind === 'reverse' ||
      lastKind === 'draw2' ||
      lastKind === 'wild4' ||
      lastKind === 'uno' ||
      lastKind === 'catch' ||
      lastKind === 'swap' ||
      lastKind === 'rotate'
    const delay = timing.base + (isActionPause ? timing.actionExtra : 0)

    const timer = window.setTimeout(() => {
      const prev = stateRef.current
      if (!prev || prev.status !== 'playing') return
      let nextState = prev
      const aiIdx = nextState.currentPlayerIndex
      const aiPlayer = nextState.players[aiIdx]
      if (!aiPlayer.isAI) return

      const catchProb =
        nextState.config.difficulty === 'hard'
          ? 0.85
          : nextState.config.difficulty === 'medium'
            ? 0.55
            : 0.25
      const vulnerableIdx = nextState.players.findIndex(
        (p, i) => i !== aiIdx && p.unoVulnerable
      )
      if (vulnerableIdx !== -1 && Math.random() < catchProb) {
        nextState = catchUnoFailure(nextState, aiIdx, vulnerableIdx)
        sound.penalty()
      }

      const unoProb =
        nextState.config.difficulty === 'hard'
          ? 0.92
          : nextState.config.difficulty === 'medium'
            ? 0.78
            : 0.5
      if (aiPlayer.hand.length === 2 && getPlayableCards(nextState, aiIdx).length > 0) {
        if (Math.random() < unoProb) {
          nextState = shoutUno(nextState, aiIdx)
        }
      }

      const move = chooseAIMove(nextState)
      const finalState = move
        ? move.pairIds
          ? playCardPair(nextState, move.pairIds, move.chosenColor)
          : playCard(nextState, move.card.id, move.chosenColor)
        : drawCardsForCurrentPlayer(nextState)

      playSoundForState(finalState)
      if (roomRef.current && isOnlineHost) {
        broadcastGameState(finalState)
      } else {
        setGameState(finalState)
      }
    }, delay)

    return () => window.clearTimeout(timer)
  }, [gameState, roomSnapshot, isOnlineHost, broadcastGameState])

  // Keyboard shortcuts for PC players
  useEffect(() => {
    if (!gameState) return
    const myIdx =
      roomSnapshot && !isOnlineHost
        ? guestViewerIndex
        : roomSnapshot && isOnlineHost
          ? 0
          : gameState.config.mode === 'ai'
            ? 0
            : gameState.currentPlayerIndex
    const isMyTurn = gameState.currentPlayerIndex === myIdx

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (showRules) {
        if (e.key === 'Escape') setShowRules(false)
        return
      }
      if (gameState.status === 'choosing-color' && isMyTurn) {
        const idx = Number.parseInt(e.key, 10) - 1
        if (idx >= 0 && idx < CARD_COLORS.length) {
          dispatchAction({ kind: 'PICK_WILD_COLOR', color: CARD_COLORS[idx] })
        }
        return
      }
      if (e.code === 'Space' && gameState.status === 'playing' && isMyTurn) {
        e.preventDefault()
        dispatchAction({ kind: 'DRAW_CARD' })
      } else if (e.key.toLowerCase() === 'u') {
        dispatchAction({ kind: 'SHOUT_UNO' })
      } else if (e.key.toLowerCase() === 'c') {
        const targetIdx = gameState.players.findIndex((p) => p.unoVulnerable)
        if (targetIdx !== -1) dispatchAction({ kind: 'CATCH_UNO', targetIndex: targetIdx })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [gameState, showRules, roomSnapshot, isOnlineHost, guestViewerIndex, dispatchAction])

  const toggleSound = () => {
    const next = !soundEnabled
    sound.enabled = next
    setSoundEnabled(next)
  }

  const toggleLang = () => {
    setLang((prev) => (prev === 'vi' ? 'en' : 'vi'))
  }

  const handleLeaveGame = () => {
    intentionalLeaveRef.current = true
    if (roomSnapshot && !isOnlineHost) {
      sendSafe(guestConnRef.current ?? undefined, { type: 'LEAVE' })
    }
    cleanupNetwork()
    setChatMessages([])
    setGameState(null)
  }

  // 1. Waiting Room (Online before match starts)
  if (roomSnapshot && !gameState) {
    return (
      <OnlineWaitingRoom
        snapshot={roomSnapshot}
        myMemberId={myMemberId}
        isHost={isOnlineHost}
        lang={lang}
        chatMessages={chatMessages}
        onSendChat={handleSendChat}
        onAddBot={handleAddBotToRoom}
        onRemoveMember={handleRemoveRoomMember}
        onStartMatch={() => startOnlineMatch()}
        onLeave={handleLeaveGame}
      />
    )
  }

  // 2. Main Lobby
  if (!gameState) {
    return (
      <>
        <LobbyScreen
          config={config}
          lang={lang}
          soundEnabled={soundEnabled}
          myAvatar={myAvatar}
          joinCode={joinCode}
          onlineBusy={onlineBusy}
          onlineError={onlineError}
          onChangeConfig={setConfig}
          onChangeAvatar={setMyAvatar}
          onChangeJoinCode={setJoinCode}
          onToggleLang={toggleLang}
          onToggleSound={toggleSound}
          onOpenRules={() => setShowRules(true)}
          onStartLocal={() => startLocalGame()}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
        />
        {showRules && <RulesModal lang={lang} onClose={() => setShowRules(false)} />}
      </>
    )
  }

  // 3. Active Game Board
  const currentPlayer = gameState.players[gameState.currentPlayerIndex]
  const viewerIdx =
    roomSnapshot && !isOnlineHost
      ? guestViewerIndex
      : roomSnapshot && isOnlineHost
        ? 0
        : undefined

  const isLocalActorsModal = viewerIdx === undefined || gameState.currentPlayerIndex === viewerIdx
  const canControlMatch = !roomSnapshot || isOnlineHost
  const canFastForward =
    !roomSnapshot &&
    gameState.config.mode === 'ai' &&
    gameState.players[0].finishedRank !== null &&
    gameState.players.filter((p) => p.finishedRank === null).every((p) => p.isAI)

  const handleFastForward = () => {
    setGameState((prev) => {
      if (!prev) return prev
      const done = fastForwardRemainingAI(prev)
      playSoundForState(done)
      return done
    })
  }

  return (
    <>
      <GameBoard
        state={gameState}
        lang={lang}
        soundEnabled={soundEnabled}
        viewerIndex={viewerIdx}
        roomCode={roomSnapshot?.roomCode}
        canChangeSpeed={canControlMatch}
        canFastForward={canFastForward}
        activeEmotes={activeEmotes}
        chatMessages={chatMessages}
        onPlayCard={(cardId) => dispatchAction({ kind: 'PLAY_CARD', cardId })}
        onPlayPair={(cardIds) => dispatchAction({ kind: 'PLAY_PAIR', cardIds })}
        onJumpIn={(cardId) => dispatchAction({ kind: 'JUMP_IN', cardId })}
        onDrawCard={() => dispatchAction({ kind: 'DRAW_CARD' })}
        onKeepDrawnCard={() => dispatchAction({ kind: 'KEEP_DRAWN' })}
        onShoutUno={() => dispatchAction({ kind: 'SHOUT_UNO' })}
        onCatchUno={(targetIndex) => dispatchAction({ kind: 'CATCH_UNO', targetIndex })}
        onSortHand={() => dispatchAction({ kind: 'SORT_HAND' })}
        onFastForward={handleFastForward}
        onCycleSpeed={handleCycleSpeed}
        onSendEmote={handleSendEmote}
        onSendChat={handleSendChat}
        onToggleLang={toggleLang}
        onToggleSound={toggleSound}
        onOpenRules={() => setShowRules(true)}
        onBackToLobby={handleLeaveGame}
      />

      {gameState.status === 'choosing-color' && isLocalActorsModal && (
        <ColorPickerModal
          lang={lang}
          onPick={(color: CardColor) => dispatchAction({ kind: 'PICK_WILD_COLOR', color })}
        />
      )}

      {gameState.status === 'choosing-swap' && isLocalActorsModal && (
        <SwapTargetModal
          state={gameState}
          lang={lang}
          onPick={(targetIndex) => dispatchAction({ kind: 'PICK_SWAP_TARGET', targetIndex })}
        />
      )}

      {gameState.status === 'pass-handoff' && (
        <PassHandoffOverlay
          playerName={currentPlayer.name}
          avatar={currentPlayer.avatar}
          lang={lang}
          onReveal={() => setGameState((prev) => (prev ? confirmPassHandoff(prev) : prev))}
        />
      )}

      {(gameState.status === 'round-over' || gameState.status === 'match-over') && (
        <VictoryModal
          state={gameState}
          lang={lang}
          canControlMatch={canControlMatch}
          onNextRound={() => {
            const scores = gameState.players.map((p) => p.score)
            const nextRound = gameState.roundNumber + 1
            if (roomSnapshot && isOnlineHost) {
              startOnlineMatch(scores, nextRound)
            } else {
              startLocalGame(scores, nextRound)
            }
          }}
          onPlayAgain={() => {
            if (roomSnapshot && isOnlineHost) {
              startOnlineMatch()
            } else {
              startLocalGame()
            }
          }}
          onBackToLobby={handleLeaveGame}
        />
      )}

      {showRules && <RulesModal lang={lang} onClose={() => setShowRules(false)} />}
    </>
  )
}

export default App
