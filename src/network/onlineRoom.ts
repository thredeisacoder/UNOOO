import Peer, { type DataConnection } from 'peerjs'
import type { CardColor, GameConfig, GameState } from '../engine/types'

export const PEER_PREFIX = 'uno-arena-v1-'

export interface RoomMember {
  id: string
  peerId?: string
  clientToken?: string
  name: string
  avatar: string
  isHost: boolean
  isAI: boolean
  connected: boolean
}

export interface RoomSnapshot {
  roomCode: string
  members: RoomMember[]
  config: GameConfig
  inGame: boolean
}

export interface ChatMessage {
  id: string
  senderName: string
  senderAvatar: string
  seatIndex?: number
  text: string
  timestamp: number
}

export type PlayerAction =
  | { kind: 'PLAY_CARD'; cardId: string }
  | { kind: 'PLAY_PAIR'; cardIds: [string, string] }
  | { kind: 'JUMP_IN'; cardId: string }
  | { kind: 'DRAW_CARD' }
  | { kind: 'KEEP_DRAWN' }
  | { kind: 'PICK_WILD_COLOR'; color: CardColor }
  | { kind: 'PICK_SWAP_TARGET'; targetIndex: number }
  | { kind: 'SHOUT_UNO' }
  | { kind: 'CATCH_UNO'; targetIndex: number }
  | { kind: 'SORT_HAND' }

export type ClientToHostMessage =
  | { type: 'JOIN'; name: string; avatar: string; clientToken: string }
  | { type: 'ACTION'; action: PlayerAction }
  | { type: 'EMOTE'; emoji: string }
  | { type: 'CHAT'; id: string; text: string }
  | { type: 'LEAVE' }

export type HostToClientMessage =
  | { type: 'ROOM_SYNC'; snapshot: RoomSnapshot; yourMemberId: string }
  | { type: 'STATE_SYNC'; state: GameState; yourIndex: number }
  | { type: 'EMOTE_EVENT'; seatIndex: number; emoji: string; id: string }
  | { type: 'CHAT_EVENT'; message: ChatMessage }
  | { type: 'CHAT_HISTORY'; messages: ChatMessage[] }
  | { type: 'ERROR'; message: string }

export function getOrCreateClientToken(): string {
  const key = 'uno_arena_client_token'
  if (typeof window === 'undefined') return `srv-${Date.now()}`
  try {
    // Use sessionStorage so separate browser tabs on the same PC get unique tokens,
    // while page refreshes in the same tab preserve their seat token!
    const existing = window.sessionStorage.getItem(key)
    if (existing) return existing
    const created = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    window.sessionStorage.setItem(key, created)
    return created
  } catch {
    return `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  }
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
}

export function createHostPeer(roomCode: string): Peer {
  return new Peer(`${PEER_PREFIX}${roomCode}`, {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  })
}

export function createGuestPeer(): Peer {
  return new Peer({
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  })
}

export function sendSafe(conn: DataConnection | undefined, msg: HostToClientMessage | ClientToHostMessage) {
  if (!conn || !conn.open) return
  try {
    conn.send(msg)
  } catch {
    // Ignore transient send error on closing channel
  }
}
