import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownUp,
  BellRing,
  Bot,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Flame,
  Gauge,
  Globe,
  HelpCircle,
  History,
  Home,
  MessageCircle,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Smile,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react'
import {
  getJumpInCards,
  getNextPlayerIndex,
  getPlayableCards,
  getPlayablePairs,
  getTopDiscard,
} from '../engine/unoEngine'
import type { CardColor, GameEvent, GameSpeed, GameState, Player, UnoCard } from '../engine/types'
import type { ChatMessage } from '../network/onlineRoom'
import { COLOR_NAMES, TEXT, formatEventMessage, type Lang } from '../i18n/translations'
import { sound } from '../utils/sound'
import { DraggableChatPopup } from './ChatBox'
import { UnoCardView } from './UnoCardView'

export interface SeatEmote {
  seatIndex: number
  emoji: string
  id: string
}

interface GameBoardProps {
  state: GameState
  lang: Lang
  soundEnabled: boolean
  viewerIndex?: number
  roomCode?: string
  canChangeSpeed?: boolean
  canFastForward?: boolean
  activeEmotes: SeatEmote[]
  chatMessages: ChatMessage[]
  onPlayCard: (cardId: string) => void
  onPlayPair: (cardIds: [string, string]) => void
  onJumpIn: (cardId: string) => void
  onDrawCard: () => void
  onKeepDrawnCard: () => void
  onShoutUno: () => void
  onCatchUno: (targetIdx: number) => void
  onSortHand: () => void
  onFastForward?: () => void
  onCycleSpeed?: () => void
  onSendEmote: (emoji: string) => void
  onSendChat: (text: string) => void
  onToggleLang: () => void
  onToggleSound: () => void
  onOpenRules: () => void
  onBackToLobby: () => void
}

const COLOR_BADGE: Record<
  CardColor,
  { dot: string; glow: string; border: string; ringAura: string; text: string; stroke: string }
> = {
  red: {
    dot: 'bg-red-500',
    glow: 'shadow-red-500/45',
    border: 'border-red-400/75',
    ringAura: 'from-red-500/25 via-rose-500/5 to-transparent',
    text: 'text-rose-300',
    stroke: '#fb7185',
  },
  blue: {
    dot: 'bg-blue-500',
    glow: 'shadow-blue-500/45',
    border: 'border-sky-400/75',
    ringAura: 'from-sky-500/25 via-blue-500/5 to-transparent',
    text: 'text-sky-300',
    stroke: '#38bdf8',
  },
  green: {
    dot: 'bg-emerald-500',
    glow: 'shadow-emerald-500/45',
    border: 'border-emerald-400/75',
    ringAura: 'from-emerald-500/25 via-green-500/5 to-transparent',
    text: 'text-emerald-300',
    stroke: '#34d399',
  },
  yellow: {
    dot: 'bg-amber-400',
    glow: 'shadow-amber-400/45',
    border: 'border-amber-300/80',
    ringAura: 'from-amber-400/25 via-yellow-500/5 to-transparent',
    text: 'text-amber-300',
    stroke: '#fbbf24',
  },
}

const QUICK_EMOTES = ['👍', '😂', '😱', '🔥', '😈']

function getSpeedLabel(speed: GameSpeed, lang: Lang): string {
  const t = TEXT[lang]
  if (speed === 'slow') return t.speedSlow
  if (speed === 'fast') return t.speedFast
  return t.speedMedium
}

function getSeatFeedbackText(
  event: GameEvent | null,
  seatIndex: number,
  lang: Lang
): { text: string; tone: 'neutral' | 'warn' | 'uno' } | null {
  if (!event) return null
  if (event.targetIndex === seatIndex) {
    if (event.kind === 'skip') {
      return { text: lang === 'vi' ? 'Bị cấm lượt ⊘' : 'Skipped ⊘', tone: 'warn' }
    }
    if (event.kind === 'draw2' || event.kind === 'wild4') {
      return {
        text: `+${event.count ?? (event.kind === 'wild4' ? 4 : 2)}!`,
        tone: 'warn',
      }
    }
    if (event.kind === 'catch') {
      return { text: `+${event.count ?? 2} ${TEXT[lang].catchUno}`, tone: 'warn' }
    }
    if (event.kind === 'swap') {
      return { text: lang === 'vi' ? 'Đổi bài!' : 'Swapped!', tone: 'neutral' }
    }
  }
  if (event.actorIndex === seatIndex) {
    if (event.kind === 'draw') {
      return {
        text: lang === 'vi' ? `Bốc +${event.count ?? 1}` : `Drew +${event.count ?? 1}`,
        tone: 'neutral',
      }
    }
    if (event.kind === 'stack-penalty') {
      return {
        text: lang === 'vi' ? `Bị dính +${event.count ?? 2}!` : `Hit +${event.count ?? 2}!`,
        tone: 'warn',
      }
    }
    if (event.kind === 'uno') {
      return { text: 'UNO!!', tone: 'uno' }
    }
    if (event.kind === 'jump-in') {
      return { text: `⚡ ${TEXT[lang].actionJumpIn}`, tone: 'uno' }
    }
    if (event.kind === 'pair') {
      return { text: '×2!', tone: 'neutral' }
    }
    if (event.kind === 'rank-out') {
      return { text: `🏆 #${event.rank ?? 1}`, tone: 'uno' }
    }
    if (event.kind === 'reverse') {
      return { text: '⇄ Reverse', tone: 'neutral' }
    }
  }
  return null
}

function getMajorNotification(
  event: GameEvent | null,
  lang: Lang
): {
  icon: string
  title: string
  detail: string
  gradient: string
  border: string
} | null {
  if (!event) return null
  const t = TEXT[lang]
  switch (event.kind) {
    case 'rank-out':
      return {
        icon: '🏆',
        title: `${t.actionRankOut} #${event.rank ?? 1}!`,
        detail: formatEventMessage(event, lang),
        gradient: 'from-amber-400/95 via-orange-500/95 to-yellow-500/95 text-slate-950',
        border: 'border-white',
      }
    case 'draw':
      return {
        icon: '🃏',
        title: `${t.actionDraw} (+${event.count ?? 1})`,
        detail: formatEventMessage(event, lang),
        gradient: 'from-sky-600/95 via-blue-700/95 to-indigo-800/95 text-white',
        border: 'border-sky-300/80',
      }
    case 'stack-penalty':
      return {
        icon: '💥',
        title: `${t.actionStackPenalty} +${event.count ?? 2} ${t.cards.toUpperCase()}!`,
        detail: formatEventMessage(event, lang),
        gradient: 'from-rose-600/95 via-red-700/95 to-rose-900/95 text-white',
        border: 'border-rose-200/85',
      }
    case 'skip':
      return {
        icon: '⊘',
        title: t.actionSkip,
        detail: formatEventMessage(event, lang),
        gradient: 'from-rose-500/95 via-red-600/95 to-red-800/95 text-white',
        border: 'border-rose-200/80',
      }
    case 'reverse':
      return {
        icon: '⇄',
        title: t.actionReverse,
        detail: formatEventMessage(event, lang),
        gradient: 'from-cyan-500/95 via-sky-600/95 to-indigo-700/95 text-white',
        border: 'border-sky-200/80',
      }
    case 'draw2':
      return {
        icon: '⚡',
        title: `+2 (${lang === 'vi' ? 'Tổng dồn' : 'Stacked'} +${event.count ?? 2})`,
        detail: formatEventMessage(event, lang),
        gradient: 'from-orange-500/95 via-red-600/95 to-rose-700/95 text-white',
        border: 'border-amber-200/85',
      }
    case 'wild4':
      return {
        icon: '🔥',
        title: `WILD +4 (${lang === 'vi' ? 'Tổng dồn' : 'Stacked'} +${event.count ?? 4})`,
        detail: formatEventMessage(event, lang),
        gradient: 'from-purple-600/95 via-rose-600/95 to-amber-500/95 text-white',
        border: 'border-white/85',
      }
    case 'uno':
      return {
        icon: '📣',
        title: t.actionUno,
        detail: formatEventMessage(event, lang),
        gradient: 'from-amber-400/95 via-orange-500/95 to-red-600/95 text-white',
        border: 'border-white/90',
      }
    case 'catch':
      return {
        icon: '🚨',
        title: t.actionCatch,
        detail: formatEventMessage(event, lang),
        gradient: 'from-rose-600/95 via-pink-600/95 to-red-800/95 text-white',
        border: 'border-rose-200/85',
      }
    case 'swap':
      return {
        icon: '🔀',
        title: t.actionSwap,
        detail: formatEventMessage(event, lang),
        gradient: 'from-teal-500/95 via-emerald-600/95 to-green-800/95 text-white',
        border: 'border-emerald-200/80',
      }
    case 'rotate':
      return {
        icon: '🌀',
        title: t.actionRotate,
        detail: formatEventMessage(event, lang),
        gradient: 'from-indigo-500/95 via-purple-600/95 to-violet-800/95 text-white',
        border: 'border-indigo-200/80',
      }
    case 'jump-in':
      return {
        icon: '⚡',
        title: t.actionJumpIn,
        detail: formatEventMessage(event, lang),
        gradient: 'from-fuchsia-600/95 via-purple-600/95 to-indigo-700/95 text-white',
        border: 'border-fuchsia-200/90',
      }
    case 'pair':
      return {
        icon: '✌️',
        title: t.actionPair,
        detail: formatEventMessage(event, lang),
        gradient: 'from-amber-400/95 via-orange-500/95 to-rose-600/95 text-white',
        border: 'border-amber-200/90',
      }
    default:
      return null
  }
}

function getCircleSeatCoords(
  opponentIdx: number,
  totalOpponents: number,
  isMobile: boolean
): { leftPct: number; topPct: number } {
  let angleDeg: number

  if (totalOpponents === 1) {
    angleDeg = 270
  } else if (totalOpponents === 2) {
    angleDeg = opponentIdx === 0 ? 205 : 335
  } else if (totalOpponents === 3) {
    angleDeg = [180, 270, 360][opponentIdx]
  } else {
    const start = isMobile ? 156 : 148
    const end = isMobile ? 384 : 392
    const t = opponentIdx / (totalOpponents - 1)
    angleDeg = start + t * (end - start)
  }

  const rad = (angleDeg * Math.PI) / 180
  const rx = isMobile ? 36 : totalOpponents >= 8 ? 42.5 : 41
  const ry = isMobile ? 37 : totalOpponents >= 8 ? 39.5 : 38.5
  const cx = 50
  const cy = isMobile ? 53 : 53

  return {
    leftPct: cx + rx * Math.cos(rad),
    topPct: cy + ry * Math.sin(rad),
  }
}

function DirectionOrbitRing({
  direction,
  strokeColor,
}: {
  direction: 1 | -1
  strokeColor: string
}) {
  return (
    <div
      className={`pointer-events-none absolute inset-[-22px] sm:inset-[-28px] flex items-center justify-center ${
        direction === 1 ? 'animate-orbit-cw' : 'animate-orbit-ccw'
      }`}
    >
      <svg
        viewBox="0 0 260 260"
        className="w-full h-full opacity-80 drop-shadow-[0_0_10px_rgba(255,255,255,0.22)]"
        style={{ transform: direction === -1 ? 'scaleX(-1)' : undefined }}
      >
        <defs>
          <marker
            id="uno-arrow-head"
            markerWidth="7"
            markerHeight="7"
            refX="5"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0.5, 6.5 3.5, 0 6.5" fill={strokeColor} />
          </marker>
        </defs>
        <path
          d="M 130 14 A 116 116 0 0 1 225 65"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          markerEnd="url(#uno-arrow-head)"
          opacity="0.9"
        />
        <path
          d="M 246 130 A 116 116 0 0 1 195 225"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          markerEnd="url(#uno-arrow-head)"
          opacity="0.9"
        />
        <path
          d="M 130 246 A 116 116 0 0 1 35 195"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          markerEnd="url(#uno-arrow-head)"
          opacity="0.9"
        />
        <path
          d="M 14 130 A 116 116 0 0 1 65 35"
          fill="none"
          stroke={strokeColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          markerEnd="url(#uno-arrow-head)"
          opacity="0.9"
        />
      </svg>
    </div>
  )
}

function OpponentCardFan({
  count,
  isLow,
  compact,
}: {
  count: number
  isLow: boolean
  compact?: boolean
}) {
  const visible = Math.min(count, compact ? 4 : 5)
  const mid = (visible - 1) / 2

  return (
    <div className="flex items-center gap-1.5">
      <div className={`flex items-end justify-center ${compact ? 'h-5' : 'h-7'}`}>
        {Array.from({ length: visible }).map((_, i) => {
          const offset = i - mid
          const rot = offset * (compact ? 10 : 8.5)
          const lift = Math.abs(offset) * (compact ? 0.8 : 1.1)
          return (
            <div
              key={i}
              style={{
                transform: `rotate(${rot}deg) translateY(${lift}px)`,
                marginLeft: i === 0 ? 0 : compact ? '-10px' : '-11px',
              }}
              className={`rounded-[4px] border border-white/85 bg-gradient-to-br from-slate-800 via-slate-900 to-black shadow-md flex items-center justify-center ${
                compact ? 'w-[14px] h-[21px]' : 'w-[18px] h-[26px]'
              }`}
            >
              <div className="w-[76%] h-[42%] rounded-full bg-gradient-to-br from-red-500 to-red-700 border border-amber-300/80 -rotate-24" />
            </div>
          )
        })}
      </div>

      <span
        className={`min-w-[24px] h-[22px] px-1.5 rounded-lg font-display font-bold text-xs flex items-center justify-center border shadow-md ${
          isLow
            ? 'bg-gradient-to-b from-rose-400 to-red-600 border-amber-200 text-white animate-pulse'
            : 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-100/80 text-slate-950'
        }`}
      >
        {count}
      </span>
    </div>
  )
}

function OpponentProfileCard({
  player,
  seatIndex,
  isCurrentTurn,
  isNextUp,
  compact,
  lang,
  lastEvent,
  emote,
  onCatch,
}: {
  player: Player
  seatIndex: number
  isCurrentTurn: boolean
  isNextUp: boolean
  compact: boolean
  lang: Lang
  lastEvent: GameEvent | null
  emote?: SeatEmote
  onCatch?: () => void
}) {
  const t = TEXT[lang]
  const feedback = getSeatFeedbackText(lastEvent, seatIndex, lang)
  const isLow = player.hand.length <= 2
  const isFinished = player.finishedRank !== null

  return (
    <div
      className={`relative rounded-2xl border backdrop-blur-xl transition-all duration-300 overflow-visible ${
        compact
          ? 'px-2.5 py-2 w-[108px] sm:w-[132px]'
          : 'px-3 py-2.5 w-[176px] sm:w-[198px]'
      } ${
        isFinished
          ? 'bg-gradient-to-br from-emerald-950/80 to-slate-950/90 border-emerald-400/50 opacity-85 z-10'
          : isCurrentTurn
            ? 'bg-gradient-to-br from-amber-500/30 via-slate-900/95 to-orange-950/85 border-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.45)] scale-[1.06] z-30'
            : isNextUp
              ? 'bg-gradient-to-br from-sky-500/20 via-slate-900/92 to-indigo-950/85 border-sky-400/65 shadow-[0_8px_24px_rgba(14,165,233,0.2)] z-20'
              : 'bg-gradient-to-br from-slate-800/85 via-slate-900/92 to-slate-950/95 border-white/15 shadow-xl z-10'
      }`}
    >
      <div className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />

      {/* Status Pill anchored top-right */}
      {isFinished ? (
        <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 border border-white/80 text-slate-950 font-display font-bold text-[9px] shadow-lg whitespace-nowrap">
          🏆 #{player.finishedRank}
        </span>
      ) : isCurrentTurn ? (
        <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 border border-white/80 text-slate-950 font-display font-bold text-[9px] uppercase tracking-wider shadow-lg whitespace-nowrap">
          ⚡ {lang === 'vi' ? 'Đang đánh' : 'Turn'}
        </span>
      ) : isNextUp ? (
        <span className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-sky-400 to-blue-600 border border-sky-200/80 text-[9px] font-bold text-white shadow-lg whitespace-nowrap">
          {t.nextUp.replace(':', '')} ▸
        </span>
      ) : null}

      {/* UNO Safe Badge */}
      {!isFinished && player.hand.length === 1 && !player.unoVulnerable && (
        <span className="absolute -top-2.5 -left-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-red-500 to-amber-500 border border-white text-[10px] font-display font-bold shadow-lg">
          UNO!
        </span>
      )}

      {/* Floating feedback pill */}
      {feedback && lastEvent && (
        <div
          key={`${lastEvent.id}-${seatIndex}`}
          className={`pointer-events-none absolute -bottom-3.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full text-[10px] font-display font-bold whitespace-nowrap shadow-xl z-30 animate-float-badge ${
            feedback.tone === 'warn'
              ? 'bg-gradient-to-r from-rose-500 to-red-600 text-white border border-rose-200'
              : feedback.tone === 'uno'
                ? 'bg-gradient-to-r from-amber-300 to-orange-500 text-slate-950 border border-white'
                : 'bg-gradient-to-r from-sky-400 to-blue-600 text-white border border-sky-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {emote && (
        <div
          key={emote.id}
          className="pointer-events-none absolute -top-7 left-2 text-2xl drop-shadow-xl z-30 animate-float-badge"
        >
          {emote.emoji}
        </div>
      )}

      {compact ? (
        <div className="flex flex-col items-center gap-1.5 pt-0.5">
          <div className="flex items-center gap-1.5 w-full justify-center min-w-0">
            <div
              className={`relative rounded-full p-[2px] shrink-0 ${
                isFinished
                  ? 'bg-emerald-400/70'
                  : isCurrentTurn
                    ? 'bg-gradient-to-tr from-amber-300 via-orange-400 to-yellow-200 shadow-md shadow-amber-400/40'
                    : isNextUp
                      ? 'bg-gradient-to-tr from-sky-400 to-indigo-400'
                      : 'bg-gradient-to-tr from-slate-500/70 to-slate-300/50'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-slate-950 flex items-center justify-center text-sm">
                {player.avatar}
              </div>
              {player.isAI && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-slate-900 border border-white/30 flex items-center justify-center">
                  <Bot className="w-2 h-2 text-amber-300" />
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="font-bold text-[11px] truncate max-w-[60px] text-white">
                {player.name}
                {player.connected === false && (
                  <span className="text-amber-300 font-normal"> (AI)</span>
                )}
              </div>
              {player.score > 0 && (
                <div className="text-[9px] text-amber-300 font-semibold leading-none">
                  {player.score} {t.pointsLabel}
                </div>
              )}
            </div>
          </div>

          {isFinished ? (
            <span className="text-[10px] font-bold text-emerald-300">
              {t.rankLabel} #{player.finishedRank}
            </span>
          ) : (
            <OpponentCardFan count={player.hand.length} isLow={isLow} compact />
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 pt-0.5">
          <div
            className={`relative rounded-full p-[2.5px] shrink-0 ${
              isFinished
                ? 'bg-emerald-400/70'
                : isCurrentTurn
                  ? 'bg-gradient-to-tr from-amber-300 via-orange-400 to-yellow-200 shadow-lg shadow-amber-400/40'
                  : isNextUp
                    ? 'bg-gradient-to-tr from-sky-400 to-indigo-400 shadow-md shadow-sky-400/25'
                    : 'bg-gradient-to-tr from-slate-500/80 to-slate-300/50'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-gradient-to-b from-slate-800 to-slate-950 flex items-center justify-center text-2xl shadow-inner">
              {player.avatar}
            </div>
            {player.isAI ? (
              <span className="absolute -bottom-0.5 -right-0.5 px-1 py-0.2 rounded-full bg-slate-900 border border-amber-300/50 text-[8px] font-bold text-amber-300 shadow">
                AI
              </span>
            ) : (
              <span
                className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-950 ${
                  player.connected === false ? 'bg-slate-500' : 'bg-emerald-400'
                }`}
              />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center justify-between gap-1">
              <span className="font-bold text-xs sm:text-sm truncate text-white">
                {player.name}
                {player.connected === false && (
                  <span className="text-[10px] text-amber-300 font-semibold"> (AI)</span>
                )}
              </span>
              {player.score > 0 && (
                <span className="text-[10px] font-bold text-amber-300 shrink-0">
                  {player.score}đ
                </span>
              )}
            </div>

            {isFinished ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                ✓ {t.rankLabel} #{player.finishedRank}
              </span>
            ) : (
              <OpponentCardFan count={player.hand.length} isLow={isLow} />
            )}
          </div>
        </div>
      )}

      {!isFinished && player.unoVulnerable && onCatch && (
        <button
          type="button"
          onClick={onCatch}
          className="mt-1.5 w-full py-1 px-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:brightness-110 border border-rose-200/80 text-white font-display font-bold text-[10px] flex items-center justify-center gap-1 animate-bounce shadow-lg cursor-pointer"
        >
          <ShieldAlert className="w-3 h-3" />
          {t.catchUno}
        </button>
      )}
    </div>
  )
}

export const GameBoard: React.FC<GameBoardProps> = ({
  state,
  lang,
  soundEnabled,
  viewerIndex,
  roomCode,
  canChangeSpeed = true,
  canFastForward = false,
  activeEmotes,
  chatMessages,
  onPlayCard,
  onPlayPair,
  onJumpIn,
  onDrawCard,
  onKeepDrawnCard,
  onShoutUno,
  onCatchUno,
  onSortHand,
  onFastForward,
  onCycleSpeed,
  onSendEmote,
  onSendChat,
  onToggleLang,
  onToggleSound,
  onOpenRules,
  onBackToLobby,
}) => {
  const t = TEXT[lang]
  const [showLog, setShowLog] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [unreadChat, setUnreadChat] = useState(0)
  const [showEmotes, setShowEmotes] = useState(false)
  const [turnBannerKey, setTurnBannerKey] = useState<string | null>(null)
  const [hitBanner, setHitBanner] = useState<{ id: string; count: number } | null>(null)
  const [chatPreview, setChatPreview] = useState<ChatMessage | null>(null)
  const prevIsBottomTurnRef = useRef<boolean>(false)
  const prevChatCountRef = useRef<number>(chatMessages.length)
  const handScrollRef = useRef<HTMLDivElement | null>(null)

  const bottomPlayerIndex =
    viewerIndex !== undefined
      ? viewerIndex
      : state.config.mode === 'ai'
        ? 0
        : state.currentPlayerIndex
  const bottomPlayer = state.players[bottomPlayerIndex]

  const opponents = useMemo(() => {
    const list: { player: Player; index: number }[] = []
    for (let offset = 1; offset < state.players.length; offset++) {
      const idx = (bottomPlayerIndex + offset) % state.players.length
      list.push({ player: state.players[idx], index: idx })
    }
    return list
  }, [state.players, bottomPlayerIndex])

  const nextUpIndex = useMemo(
    () =>
      getNextPlayerIndex(
        state.currentPlayerIndex,
        state.direction,
        state.players.length,
        1,
        state.players
      ),
    [state.currentPlayerIndex, state.direction, state.players]
  )

  const isBottomTurn =
    bottomPlayer.finishedRank === null &&
    state.currentPlayerIndex === bottomPlayerIndex &&
    (state.status === 'playing' || state.status === 'drawn-decision')

  useEffect(() => {
    if (isBottomTurn && !prevIsBottomTurnRef.current) {
      const id = `turn-${Date.now()}`
      setTurnBannerKey(id)
      sound.yourTurn()
      const timer = window.setTimeout(() => {
        setTurnBannerKey((curr) => (curr === id ? null : curr))
      }, 2400)
      prevIsBottomTurnRef.current = true
      return () => window.clearTimeout(timer)
    }
    prevIsBottomTurnRef.current = isBottomTurn
  }, [isBottomTurn])

  // Track unread chat messages and show a brief preview when chat drawer is closed
  useEffect(() => {
    if (showChat) {
      setUnreadChat(0)
      setChatPreview(null)
    } else if (chatMessages.length > prevChatCountRef.current) {
      setUnreadChat((n) => n + (chatMessages.length - prevChatCountRef.current))
      const latest = chatMessages[chatMessages.length - 1]
      if (latest) {
        setChatPreview(latest)
        const timer = window.setTimeout(() => {
          setChatPreview((curr) => (curr?.id === latest.id ? null : curr))
        }, 3500)
        prevChatCountRef.current = chatMessages.length
        return () => window.clearTimeout(timer)
      }
    }
    prevChatCountRef.current = chatMessages.length
  }, [chatMessages, showChat])

  // Notify clearly when the bottom player gets hit with penalty draw cards
  useEffect(() => {
    const evt = state.lastEvent
    if (!evt) return
    const gotHit =
      evt.targetIndex === bottomPlayerIndex &&
      (evt.kind === 'stack-penalty' ||
        evt.kind === 'catch' ||
        ((evt.kind === 'draw2' || evt.kind === 'wild4') && evt.actorIndex !== bottomPlayerIndex))
    if (gotHit && (evt.count ?? 0) > 0) {
      const hitId = evt.id
      setHitBanner({ id: hitId, count: evt.count ?? 2 })
      const timer = window.setTimeout(() => {
        setHitBanner((curr) => (curr?.id === hitId ? null : curr))
      }, 3000)
      return () => window.clearTimeout(timer)
    }
  }, [state.lastEvent, bottomPlayerIndex])

  const playableIds = useMemo(() => {
    if (!isBottomTurn) return new Set<string>()
    return new Set(getPlayableCards(state, bottomPlayerIndex).map((c) => c.id))
  }, [state, isBottomTurn, bottomPlayerIndex])

  const jumpInIds = useMemo(() => {
    if (isBottomTurn || state.status !== 'playing') return new Set<string>()
    return new Set(getJumpInCards(state, bottomPlayerIndex).map((c) => c.id))
  }, [state, isBottomTurn, bottomPlayerIndex])

  const playablePairs = useMemo(() => {
    if (!isBottomTurn || state.status !== 'playing') return []
    return getPlayablePairs(state, bottomPlayerIndex)
  }, [state, isBottomTurn, bottomPlayerIndex])

  const pairLookup = useMemo(() => {
    const map = new Map<string, [string, string]>()
    for (const pair of playablePairs) {
      map.set(pair.cardIds[0], pair.cardIds)
      map.set(pair.cardIds[1], pair.cardIds)
    }
    return map
  }, [playablePairs])

  const topDiscard = getTopDiscard(state)
  const recentDiscards = state.discardPile.slice(-3)
  const activeColorStyle = COLOR_BADGE[state.activeColor]

  const canShoutUno =
    bottomPlayer.finishedRank === null &&
    bottomPlayer.hand.length <= 2 &&
    bottomPlayer.hand.length >= 1 &&
    !bottomPlayer.saidUno &&
    (bottomPlayer.hand.length === 1 || isBottomTurn)

  const isPreparingUno =
    bottomPlayer.finishedRank === null &&
    bottomPlayer.hand.length === 2 &&
    !bottomPlayer.saidUno &&
    isBottomTurn &&
    playableIds.size > 0
  const isUrgentUno =
    bottomPlayer.finishedRank === null &&
    bottomPlayer.hand.length === 1 &&
    !bottomPlayer.saidUno
  const showUnoCalloutBanner = isPreparingUno || isUrgentUno

  const catchableOpponent = opponents.find(
    (o) => o.player.finishedRank === null && o.player.unoVulnerable
  )
  const mustDraw = isBottomTurn && playableIds.size === 0 && state.status === 'playing'
  const currentActor = state.players[state.currentPlayerIndex]

  const drawnCard: UnoCard | undefined = state.drawnPlayableCardId
    ? bottomPlayer.hand.find((c) => c.id === state.drawnPlayableCardId)
    : undefined

  const flyAnimationClass = useMemo(() => {
    const actorIdx = state.lastEvent?.actorIndex
    if (actorIdx === undefined) return 'animate-pop-in'
    if (actorIdx === bottomPlayerIndex) return 'animate-fly-bottom'
    const oppPos = opponents.findIndex((o) => o.index === actorIdx)
    if (oppPos === -1 || opponents.length <= 1) return 'animate-fly-top'
    const ratio = oppPos / (opponents.length - 1)
    if (ratio < 0.34) return 'animate-fly-left'
    if (ratio > 0.66) return 'animate-fly-right'
    return 'animate-fly-top'
  }, [state.lastEvent?.actorIndex, bottomPlayerIndex, opponents])

  const majorNotification = useMemo(
    () => getMajorNotification(state.lastEvent, lang),
    [state.lastEvent, lang]
  )

  const bottomEmote = activeEmotes.find((e) => e.seatIndex === bottomPlayerIndex)
  const bottomFeedback = getSeatFeedbackText(state.lastEvent, bottomPlayerIndex, lang)

  // Dynamic card overlap so large hands fit cleanly without clipping
  const handCount = bottomPlayer.hand.length
  const overlapPx =
    handCount <= 7
      ? -6
      : handCount <= 12
        ? -18
        : handCount <= 18
          ? -30
          : -38

  const scrollHandBy = (delta: number) => {
    handScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
  }

  const renderSeat = (item: { player: Player; index: number }, compact: boolean) => (
    <OpponentProfileCard
      key={item.player.id}
      player={item.player}
      seatIndex={item.index}
      isCurrentTurn={state.currentPlayerIndex === item.index}
      isNextUp={nextUpIndex === item.index}
      compact={compact}
      lang={lang}
      lastEvent={state.lastEvent}
      emote={activeEmotes.find((e) => e.seatIndex === item.index)}
      onCatch={
        bottomPlayer.finishedRank === null &&
        item.player.finishedRank === null &&
        item.player.unoVulnerable
          ? () => onCatchUno(item.index)
          : undefined
      }
    />
  )

  return (
    <div className="h-dvh w-full felt-table text-white flex flex-col justify-between overflow-hidden select-none relative">
      {/* Ambient Color Glow behind table */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-12 bottom-28 bg-radial ${activeColorStyle.ringAura} opacity-75 transition-all duration-700`}
      />

      {/* Top HUD Bar */}
      <header className="w-full px-2.5 sm:px-5 pt-2.5 pb-1 flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToLobby}
            className="btn-game px-3 py-1.5 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">{t.newGame}</span>
          </button>

          {roomCode && (
            <span className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-emerald-500/25 to-emerald-900/40 border border-emerald-400/45 text-xs font-display font-bold text-emerald-200 flex items-center gap-1.5 shadow">
              <Wifi className="w-3.5 h-3.5 text-emerald-300" />
              {roomCode}
            </span>
          )}

          {state.config.targetScore > 0 && (
            <span className="hidden md:inline-flex px-3 py-1.5 rounded-xl bg-slate-900/75 border border-white/15 text-[11px] font-semibold text-amber-200 shadow">
              {t.round} #{state.roundNumber} • {state.config.targetScore} {t.pointsLabel}
            </span>
          )}
        </div>

        {/* Center Turn Status Banner */}
        <div
          className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-display font-bold border-2 flex items-center gap-2 max-w-[48vw] truncate transition-all duration-300 shadow-xl ${
            isBottomTurn
              ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 text-slate-950 border-white/90 shadow-amber-500/30'
              : 'bg-gradient-to-b from-slate-800/95 to-slate-950/95 text-slate-100 border-white/20'
          }`}
        >
          <span className="text-base leading-none">{currentActor.avatar}</span>
          <span className="truncate">
            {isBottomTurn
              ? t.yourTurn
              : currentActor.isAI
                ? `${currentActor.name} ${t.aiThinking}`
                : `${t.turnOf} ${currentActor.name}`}
          </span>
        </div>

        {/* Right Utility Buttons */}
        <div className="flex items-center gap-1.5">
          {canChangeSpeed && onCycleSpeed && (
            <button
              type="button"
              onClick={onCycleSpeed}
              title={t.speedLabel}
              className="btn-game px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Gauge className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden sm:inline">{getSpeedLabel(state.config.speed, lang)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowChat((v) => !v)
              setShowLog(false)
            }}
            aria-label={t.chatTitle}
            className={`btn-game relative px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
              showChat
                ? 'bg-gradient-to-b from-sky-400 to-blue-600 border-sky-200 text-slate-950'
                : 'bg-gradient-to-b from-sky-500/25 to-blue-900/45 hover:brightness-115 border-sky-400/40 text-sky-100'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 text-sky-300" />
            <span>Chat</span>
            {unreadChat > 0 && !showChat && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 border border-white text-[9px] font-bold text-white flex items-center justify-center animate-bounce">
                {unreadChat > 9 ? '9+' : unreadChat}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowLog((v) => !v)
              setShowChat(false)
            }}
            aria-label={t.history}
            className={`btn-game p-2 rounded-xl border cursor-pointer transition ${
              showLog
                ? 'bg-gradient-to-b from-amber-400 to-orange-500 border-amber-200 text-slate-950'
                : 'bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border-white/15 text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? t.soundOn : t.soundOff}
            className="btn-game p-2 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="btn-game hidden sm:flex px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 text-[11px] font-bold items-center gap-1 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300" />
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label={t.rulesTitle}
            className="btn-game p-2 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-amber-300" />
          </button>
        </div>
      </header>

      {/* Expandable Action History Drawer */}
      {showLog && (
        <div className="absolute top-14 right-3 z-40 w-72 max-w-[90vw] rounded-2xl bg-slate-900/95 border border-white/20 p-3 shadow-2xl backdrop-blur-xl animate-pop-in">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-2">
            {t.history}
          </div>
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 text-xs">
            {state.eventLog.slice(0, 12).map((evt) => (
              <div
                key={evt.id}
                className="px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-slate-200"
              >
                {formatEventMessage(evt, lang)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expandable Draggable Live Chat Popup */}
      {showChat && (
        <DraggableChatPopup
          messages={chatMessages}
          lang={lang}
          onSend={onSendChat}
          onClose={() => setShowChat(false)}
        />
      )}

      {/* Brief floating preview bubble when new chat arrives while popup is closed */}
      {!showChat && chatPreview && (
        <button
          type="button"
          onClick={() => setShowChat(true)}
          className="fixed top-14 right-3 z-40 max-w-[85vw] sm:max-w-xs px-3.5 py-2 rounded-2xl bg-slate-900/95 border border-sky-400/50 shadow-2xl backdrop-blur-xl flex items-center gap-2 text-left cursor-pointer animate-pop-in"
        >
          <span className="text-base leading-none shrink-0">{chatPreview.senderAvatar}</span>
          <div className="min-w-0 text-xs">
            <span className="font-bold text-amber-300 mr-1">{chatPreview.senderName}:</span>
            <span className="text-slate-100 truncate block max-w-[200px]">{chatPreview.text}</span>
          </div>
        </button>
      )}

      {/* Mobile High-Player Strip when 7-12 players on narrow screens */}
      {opponents.length >= 6 && (
        <section className="md:hidden w-full px-2 pt-1 shrink-0 z-20">
          <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar py-2 px-1">
            {opponents.map((item) => renderSeat(item, true))}
          </div>
        </section>
      )}

      {/* Main Circular Ring Table Arena */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-2 sm:px-4 relative flex items-center justify-center min-h-0">
        {/* Subtle Dashed Seating Ring Path on Desktop */}
        <div className="pointer-events-none hidden md:block absolute left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2 w-[82%] h-[77%] rounded-[999px] border border-dashed border-white/10" />

        {/* Desktop Circular Opponent Ring */}
        <div className="hidden md:block pointer-events-none absolute inset-0">
          {opponents.map((item, idx) => {
            const { leftPct, topPct } = getCircleSeatCoords(idx, opponents.length, false)
            return (
              <div
                key={item.player.id}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              >
                {renderSeat(item, opponents.length >= 7)}
              </div>
            )
          })}
        </div>

        {/* Mobile Circular Opponent Ring (2–6 players) */}
        {opponents.length <= 5 && (
          <div className="md:hidden pointer-events-none absolute inset-0">
            {opponents.map((item, idx) => {
              const { leftPct, topPct } = getCircleSeatCoords(idx, opponents.length, true)
              return (
                <div
                  key={item.player.id}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-500"
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                >
                  {renderSeat(item, true)}
                </div>
              )
            })}
          </div>
        )}

        {/* Large Polished Notification Card Overlay (non-blocking, crisp & readable) */}
        {majorNotification && state.lastEvent && (
          <div
            key={`notif-${state.lastEvent.id}`}
            className={`pointer-events-none absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 w-max max-w-[92vw] px-4 py-2 sm:px-5 sm:py-2.5 rounded-2xl bg-gradient-to-r border-2 shadow-[0_14px_36px_rgba(0,0,0,0.55)] backdrop-blur-md flex items-center gap-3 animate-spotlight ${majorNotification.gradient} ${majorNotification.border}`}
          >
            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-black/25 border border-white/25 flex items-center justify-center text-xl sm:text-2xl shrink-0 shadow-inner">
              {majorNotification.icon}
            </span>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm sm:text-base leading-tight">
                {majorNotification.title}
              </div>
              <div className="text-xs sm:text-sm opacity-95 font-medium truncate max-w-[66vw] sm:max-w-[360px]">
                {majorNotification.detail}
              </div>
            </div>
          </div>
        )}

        {/* Center Luxury Oval Table + Spinning Direction Ring */}
        <div
          className={`relative z-20 flex items-center justify-center ${
            opponents.length <= 5
              ? 'w-[225px] h-[195px] sm:w-[400px] sm:h-[260px] md:w-[440px] md:h-[265px]'
              : 'w-[280px] h-[210px] sm:w-[410px] sm:h-[260px] md:w-[430px] md:h-[260px]'
          } translate-y-2 md:translate-y-3`}
        >
          <DirectionOrbitRing direction={state.direction} strokeColor={activeColorStyle.stroke} />

          <div
            className={`casino-oval relative w-full h-full rounded-[999px] border-[3px] ${activeColorStyle.border} ${activeColorStyle.glow} flex flex-col items-center justify-center px-4 py-3 transition-colors duration-500`}
          >
            <div className="pointer-events-none absolute inset-2 sm:inset-3 rounded-[999px] border border-white/10" />

            {/* Direction & Active Color Top Pill */}
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 sm:px-4 py-1 rounded-full bg-gradient-to-b from-slate-800 to-slate-950 border border-white/25 flex items-center gap-1.5 sm:gap-2 shadow-xl whitespace-nowrap z-20">
              <span className={`w-3 h-3 rounded-full ${activeColorStyle.dot} ring-2 ring-white/80 shadow`} />
              <span className={`text-[11px] sm:text-xs font-display font-bold ${activeColorStyle.text}`}>
                {COLOR_NAMES[lang][state.activeColor]}
              </span>
              <span className="text-slate-500">•</span>
              {state.direction === 1 ? (
                <span className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-amber-300">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.dirClockwise}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-sky-300">
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.dirCounterClockwise}</span>
                </span>
              )}
            </div>

            {/* Active Stacking Indicator Pill */}
            {state.pendingDrawCount > 0 && (
              <div className="mb-2 px-3.5 py-1 rounded-full bg-gradient-to-r from-rose-600 to-orange-500 border-2 border-amber-200 text-white font-display font-bold text-xs flex items-center gap-1.5 shadow-xl animate-pulse z-20">
                <Flame className="w-3.5 h-3.5 text-amber-200" />
                <span>
                  {t.stackActiveBanner}: +{state.pendingDrawCount} {t.cards}
                </span>
              </div>
            )}

            {/* Subtle Narrative Line for normal card plays */}
            {state.lastEvent && !majorNotification && (
              <div
                key={`toast-${state.lastEvent.id}`}
                className="mb-2 px-3.5 py-1 rounded-full bg-slate-950/85 border border-white/15 text-xs font-medium text-slate-100 shadow-lg animate-pop-in text-center max-w-[90%] truncate z-10"
              >
                {formatEventMessage(state.lastEvent, lang)}
              </div>
            )}

            {/* Draw & Discard Piles */}
            <div className="relative z-10 flex items-center gap-4 sm:gap-9">
              {/* Draw Pile */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="relative">
                  <div className="absolute top-1 left-1 w-full h-full rounded-xl sm:rounded-2xl bg-slate-800 border border-white/35 pointer-events-none" />
                  <div className="absolute top-2 left-2 w-full h-full rounded-xl sm:rounded-2xl bg-slate-900 border border-white/25 pointer-events-none" />
                  <UnoCardView
                    faceDown
                    size="md"
                    onClick={isBottomTurn && state.status === 'playing' ? onDrawCard : undefined}
                    className={
                      mustDraw
                        ? 'ring-4 ring-amber-400 animate-pulse-ring'
                        : isBottomTurn && state.status === 'playing'
                          ? 'hover:-translate-y-1.5'
                          : ''
                    }
                    ariaLabel={t.drawPile}
                  />
                  <span className="absolute -bottom-2 -right-2 px-1.5 py-0.5 rounded-full bg-slate-950 border border-amber-300/60 text-[10px] font-display font-bold text-amber-200 shadow-lg">
                    {state.drawPile.length}
                  </span>
                  {state.pendingDrawCount > 0 && (
                    <span className="absolute -top-3 -left-3 px-2 py-0.5 rounded-full bg-gradient-to-r from-rose-500 to-red-600 border-2 border-white text-xs font-display font-bold shadow-xl animate-bounce">
                      +{state.pendingDrawCount}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!(isBottomTurn && state.status === 'playing')}
                  onClick={isBottomTurn && state.status === 'playing' ? onDrawCard : undefined}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-display font-bold border transition ${
                    isBottomTurn && state.status === 'playing'
                      ? mustDraw
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 border-white shadow-lg cursor-pointer animate-pulse'
                        : 'bg-white/15 hover:bg-white/25 text-white border-white/25 cursor-pointer'
                      : 'bg-black/25 text-slate-400 border-white/10 cursor-default'
                  }`}
                >
                  {state.pendingDrawCount > 0 && isBottomTurn
                    ? `${t.takePenalty} +${state.pendingDrawCount}`
                    : t.drawPile}
                </button>
              </div>

              {/* Discard Pile */}
              <div className="flex flex-col items-center gap-1.5">
                <div className="relative w-[64px] h-[96px] sm:w-[78px] sm:h-[116px] lg:w-[88px] lg:h-[130px]">
                  {recentDiscards.map((card, i) => {
                    const isTop = i === recentDiscards.length - 1
                    const rotateDeg = isTop ? 0 : i === 0 ? -10 : 8
                    return (
                      <div
                        key={card.id}
                        className={`absolute inset-0 ${isTop ? flyAnimationClass : ''}`}
                        style={!isTop ? { transform: `rotate(${rotateDeg}deg)` } : undefined}
                      >
                        <UnoCardView card={card} size="md" />
                      </div>
                    )
                  })}
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-black/30 border border-white/10 text-[10px] sm:text-[11px] font-semibold text-slate-200">
                  {topDiscard.color === 'wild'
                    ? COLOR_NAMES[lang][state.activeColor]
                    : t.discardPile}
                </span>
              </div>
            </div>

            {/* Drawn Playable Decision Prompt */}
            {state.status === 'drawn-decision' && drawnCard && isBottomTurn && (
              <div className="mt-2 px-3.5 py-1.5 rounded-2xl bg-emerald-950/95 border border-emerald-400/60 flex flex-wrap items-center justify-center gap-2 shadow-2xl animate-pop-in z-20">
                <span className="text-[11px] sm:text-xs font-semibold text-emerald-200">
                  {t.playDrawnQuestion}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onPlayCard(drawnCard.id)}
                    className="btn-game px-3 py-1 rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-500 text-slate-950 font-display font-bold text-xs cursor-pointer transition"
                  >
                    {t.playNow}
                  </button>
                  <button
                    type="button"
                    onClick={onKeepDrawnCard}
                    className="btn-game px-3 py-1 rounded-xl bg-gradient-to-b from-slate-600 to-slate-800 text-white font-semibold text-xs cursor-pointer transition"
                  >
                    {t.keepCard}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Bottom Player Action Bar + Hand (or Spectator View if already finished!) */}
      <footer className="w-full max-w-6xl mx-auto px-2.5 sm:px-4 pb-[max(0.65rem,env(safe-area-inset-bottom))] shrink-0 relative z-30">
        {/* Personal Hit Notification Banner (when YOU just got hit with +2/+4/stack/catch) */}
        {hitBanner && (
          <div key={hitBanner.id} className="flex justify-center mb-2 pointer-events-none">
            <div className="px-5 py-2 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-orange-600 border-2 border-amber-200 text-white font-display font-bold text-sm sm:text-base shadow-2xl animate-bounce">
              {t.youGotHitBanner} +{hitBanner.count} {t.cards.toUpperCase()}!
            </div>
          </div>
        )}

        {/* Bold "Your Turn!" or "Incoming Stack!" Notification Banner */}
        {(turnBannerKey || (isBottomTurn && state.pendingDrawCount > 0)) &&
          isBottomTurn &&
          !showUnoCalloutBanner &&
          !hitBanner && (
            <div
              key={turnBannerKey ?? `stack-${state.pendingDrawCount}`}
              className="flex justify-center mb-2 pointer-events-none"
            >
              <div
                className={`px-5 py-2 rounded-2xl border-2 font-display font-bold text-sm sm:text-base flex items-center gap-2.5 shadow-2xl animate-pop-in ${
                  state.pendingDrawCount > 0
                    ? 'bg-gradient-to-r from-rose-600 via-red-500 to-orange-500 border-amber-200 text-white'
                    : 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 border-white text-slate-950'
                }`}
              >
                <Sparkles className="w-5 h-5" />
                <span>
                  {state.pendingDrawCount > 0
                    ? `${t.yourTurnStackToast} (+${state.pendingDrawCount} ${t.cards})`
                    : t.yourTurnToast}
                </span>
              </div>
            </div>
          )}

        {/* Prominent UNO Preparation / Urgent Banner */}
        {showUnoCalloutBanner && (
          <div className="flex justify-center mb-2">
            <button
              type="button"
              onClick={onShoutUno}
              className={`btn-game px-5 py-2 rounded-2xl border-2 font-display font-bold text-sm sm:text-base flex items-center gap-2 shadow-2xl cursor-pointer animate-bounce ${
                isUrgentUno
                  ? 'bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 border-white text-white'
                  : 'bg-gradient-to-r from-amber-300 via-orange-400 to-red-500 border-white text-slate-950'
              }`}
            >
              <BellRing className="w-4 h-4 animate-ping" />
              <span>{isUrgentUno ? t.unoUrgentBanner : t.unoPrepareBanner}</span>
            </button>
          </div>
        )}

        {/* Emote Picker Popover */}
        {showEmotes && (
          <div className="mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-900/95 border border-white/20 shadow-2xl animate-pop-in">
            {QUICK_EMOTES.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onSendEmote(emoji)
                  setShowEmotes(false)
                }}
                className="w-9 h-9 rounded-xl hover:bg-white/15 text-xl flex items-center justify-center cursor-pointer transition active:scale-90"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {bottomPlayer.finishedRank !== null ? (
          /* Spectator Bar when bottom player finished early while others battle for Last Place */
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/90 via-slate-900/95 to-emerald-950/90 border border-emerald-400/50 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center text-slate-950 shadow-lg">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="font-display font-bold text-base sm:text-lg text-emerald-200">
                  {t.finishedRankBanner} #{bottomPlayer.finishedRank}!
                </div>
                <div className="text-xs text-slate-300">{t.watchingForLoser}</div>
              </div>
            </div>

            {canFastForward && onFastForward && (
              <button
                type="button"
                onClick={onFastForward}
                className="btn-game px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-display font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                {t.fastForward}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Player Controls Bar */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-slate-900/80 border border-white/15 backdrop-blur-md shadow-xl mb-1">
              <div className="relative flex items-center gap-2 min-w-0">
                {bottomEmote && (
                  <span
                    key={bottomEmote.id}
                    className="absolute -top-9 left-0 text-3xl animate-float-badge pointer-events-none drop-shadow-xl"
                  >
                    {bottomEmote.emoji}
                  </span>
                )}
                {bottomFeedback && state.lastEvent && (
                  <span
                    key={`bf-${state.lastEvent.id}`}
                    className="absolute -top-8 left-12 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-display font-bold text-[11px] animate-float-badge pointer-events-none shadow-lg"
                  >
                    {bottomFeedback.text}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setShowEmotes((v) => !v)}
                  aria-label="Emote"
                  className="btn-game p-2 rounded-xl bg-gradient-to-b from-slate-700 to-slate-800 hover:brightness-110 border border-white/15 cursor-pointer"
                >
                  <Smile className="w-4 h-4 text-amber-300" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowChat((v) => !v)
                    setShowLog(false)
                  }}
                  aria-label={t.chatTitle}
                  className={`btn-game relative px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    showChat
                      ? 'bg-gradient-to-b from-sky-400 to-blue-600 border-sky-200 text-slate-950'
                      : 'bg-gradient-to-b from-sky-500/25 to-blue-900/50 hover:brightness-115 border-sky-400/40 text-sky-100'
                  }`}
                >
                  <MessageCircle className="w-4 h-4 text-sky-300" />
                  <span className="hidden sm:inline">Chat</span>
                  {unreadChat > 0 && !showChat && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 border border-white text-[9px] font-bold text-white flex items-center justify-center animate-bounce">
                      {unreadChat > 9 ? '9+' : unreadChat}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`rounded-full p-[2px] shrink-0 ${
                      isBottomTurn
                        ? 'bg-gradient-to-tr from-amber-300 to-orange-400 shadow shadow-amber-400/35'
                        : 'bg-slate-600/70'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-slate-950 flex items-center justify-center text-lg">
                      {bottomPlayer.avatar}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm truncate">{bottomPlayer.name}</div>
                    <div className="text-[10px] sm:text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="font-semibold text-amber-300">
                        {bottomPlayer.hand.length}{' '}
                        {bottomPlayer.hand.length === 1 ? t.card : t.cards}
                      </span>
                      {bottomPlayer.score > 0 && (
                        <span>
                          • {bottomPlayer.score} {t.pointsLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onSortHand}
                  className="btn-game px-3 py-2 rounded-xl bg-gradient-to-b from-sky-500/30 to-blue-700/40 hover:brightness-115 border border-sky-300/35 text-xs font-bold text-sky-100 flex items-center gap-1.5 cursor-pointer transition"
                >
                  <ArrowDownUp className="w-3.5 h-3.5 text-sky-300" />
                  <span>{t.sortHand}</span>
                </button>

                {catchableOpponent && (
                  <button
                    type="button"
                    onClick={() => onCatchUno(catchableOpponent.index)}
                    className="btn-game px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 hover:brightness-110 border border-rose-200 text-white font-display font-bold text-xs flex items-center gap-1.5 shadow-lg animate-bounce cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    {t.catchUno}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onShoutUno}
                  disabled={!canShoutUno}
                  className={`btn-game relative px-4 py-2 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 transition border ${
                    bottomPlayer.saidUno && bottomPlayer.hand.length <= 2
                      ? 'bg-gradient-to-b from-emerald-500/50 to-emerald-700/60 border-emerald-300 text-emerald-100 cursor-default shadow-lg shadow-emerald-500/25'
                      : canShoutUno
                        ? 'bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 border-white text-white shadow-xl shadow-red-500/50 animate-pulse-ring cursor-pointer scale-105'
                        : 'bg-gradient-to-b from-slate-800/80 to-slate-900/90 text-slate-500 border-white/10 cursor-not-allowed'
                  }`}
                >
                  <BellRing className={`w-4 h-4 ${canShoutUno ? 'animate-bounce' : ''}`} />
                  <span>
                    {bottomPlayer.saidUno && bottomPlayer.hand.length <= 2
                      ? t.unoReady
                      : t.shoutUno}
                  </span>
                  {canShoutUno && (
                    <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[9px] font-bold border border-white shadow">
                      {bottomPlayer.hand.length}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Pair Play Pills + Turn/Jump-In Hints */}
            {playablePairs.length > 0 && isBottomTurn && (
              <div className="flex items-center justify-center gap-2 flex-wrap mt-1">
                {playablePairs.map((pair) => (
                  <button
                    key={pair.key}
                    type="button"
                    onClick={() => onPlayPair(pair.cardIds)}
                    className="btn-game px-3 py-1 rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-500 border border-white text-slate-950 font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:brightness-110 transition"
                  >
                    <span>✌️ {t.playPairBtn}:</span>
                    <span>
                      {pair.color !== 'wild' ? COLOR_NAMES[lang][pair.color] : 'Wild'}{' '}
                      {pair.value.toUpperCase()} ×2
                    </span>
                  </button>
                ))}
              </div>
            )}

            {jumpInIds.size > 0 ? (
              <div className="text-center text-xs font-display font-bold text-fuchsia-300 mt-1 animate-pulse">
                {t.jumpInHint}
              </div>
            ) : isBottomTurn ? (
              <div className="text-center text-[11px] text-amber-200/95 font-medium mt-0.5">
                {state.pendingDrawCount > 0
                  ? t.hintStacking
                  : playableIds.size > 0
                    ? `${playableIds.size} ${t.playableCount} • ${t.hintPlayable}`
                    : t.hintMustDraw}
              </div>
            ) : null}

            {/* Zero-Clipping Hand Tray with Scroll Arrows for Large Hands */}
            <div className="relative flex items-center">
              {handCount >= 11 && (
                <button
                  type="button"
                  onClick={() => scrollHandBy(-200)}
                  aria-label="Scroll left"
                  className="hidden sm:flex shrink-0 w-8 h-12 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/20 items-center justify-center mr-1 cursor-pointer shadow-lg z-20"
                >
                  <ChevronLeft className="w-5 h-5 text-amber-300" />
                </button>
              )}

              <div
                ref={handScrollRef}
                className="w-full overflow-x-auto no-scrollbar pt-4 pb-1.5 px-4 sm:px-6"
              >
                <div className="w-fit mx-auto flex items-end">
                  {bottomPlayer.hand.map((card, idx) => {
                    const isPlayable = playableIds.has(card.id)
                    const isJumpIn = jumpInIds.has(card.id)
                    const isDrawnChoice = state.drawnPlayableCardId === card.id
                    const pairIds = pairLookup.get(card.id)
                    return (
                      <UnoCardView
                        key={card.id}
                        card={card}
                        size="md"
                        playable={isPlayable}
                        jumpIn={isJumpIn}
                        dimmed={isBottomTurn && !isPlayable}
                        highlighted={isDrawnChoice}
                        pairBadge={pairIds ? t.pairBadge : undefined}
                        onPlayPair={pairIds ? () => onPlayPair(pairIds) : undefined}
                        style={idx > 0 ? { marginLeft: `${overlapPx}px` } : undefined}
                        onClick={
                          isJumpIn
                            ? () => onJumpIn(card.id)
                            : isPlayable
                              ? () => onPlayCard(card.id)
                              : undefined
                        }
                      />
                    )
                  })}
                </div>
              </div>

              {handCount >= 11 && (
                <button
                  type="button"
                  onClick={() => scrollHandBy(200)}
                  aria-label="Scroll right"
                  className="hidden sm:flex shrink-0 w-8 h-12 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/20 items-center justify-center ml-1 cursor-pointer shadow-lg z-20"
                >
                  <ChevronRight className="w-5 h-5 text-amber-300" />
                </button>
              )}
            </div>
          </>
        )}
      </footer>
    </div>
  )
}
