import React from 'react'
import type { CardColor, UnoCard } from '../engine/types'

export type CardSize = 'xs' | 'sm' | 'md' | 'lg'

interface UnoCardViewProps {
  card?: UnoCard
  faceDown?: boolean
  size?: CardSize
  playable?: boolean
  jumpIn?: boolean
  dimmed?: boolean
  highlighted?: boolean
  pairBadge?: string
  onPlayPair?: () => void
  onClick?: () => void
  className?: string
  style?: React.CSSProperties
  ariaLabel?: string
}

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: 'w-7 h-10 rounded-md border-[1.5px]',
  sm: 'w-12 h-[72px] rounded-lg border-2',
  md: 'w-[64px] h-[96px] sm:w-[78px] sm:h-[116px] lg:w-[88px] lg:h-[130px] rounded-xl border-[2.5px]',
  lg: 'w-[78px] h-[116px] sm:w-[94px] sm:h-[140px] rounded-2xl border-[3px]',
}

const COLOR_STYLES: Record<CardColor | 'wild', { bg: string; text: string; ring: string }> = {
  red: {
    bg: 'bg-gradient-to-br from-rose-500 via-red-600 to-red-700',
    text: 'text-red-600',
    ring: 'shadow-red-950/50',
  },
  blue: {
    bg: 'bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700',
    text: 'text-blue-600',
    ring: 'shadow-blue-950/50',
  },
  green: {
    bg: 'bg-gradient-to-br from-emerald-400 via-emerald-600 to-green-700',
    text: 'text-emerald-600',
    ring: 'shadow-emerald-950/50',
  },
  yellow: {
    bg: 'bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500',
    text: 'text-amber-600',
    ring: 'shadow-amber-950/50',
  },
  wild: {
    bg: 'bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950',
    text: 'text-slate-900',
    ring: 'shadow-black/60',
  },
}

function getCornerLabel(value: UnoCard['value']): string {
  switch (value) {
    case 'skip':
      return '⊘'
    case 'reverse':
      return '⇄'
    case 'draw2':
      return '+2'
    case 'wild':
      return 'W'
    case 'wild4':
      return '+4'
    default:
      return value
  }
}

function CenterSymbol({ card, size }: { card: UnoCard; size: CardSize }) {
  const isSmall = size === 'sm' || size === 'xs'
  const textSize = isSmall ? 'text-xl' : 'text-3xl sm:text-4xl'

  if (card.value === 'wild') {
    return (
      <div className="relative w-9 h-9 sm:w-12 sm:h-12 rounded-full overflow-hidden border-2 border-white shadow-md rotate-12">
        <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
          <div className="bg-red-500" />
          <div className="bg-blue-500" />
          <div className="bg-amber-400" />
          <div className="bg-emerald-500" />
        </div>
      </div>
    )
  }

  if (card.value === 'wild4') {
    return (
      <div className="relative w-10 h-9 sm:w-12 sm:h-11 flex items-center justify-center">
        <span className="absolute -translate-x-2.5 -translate-y-1.5 w-3.5 h-5 sm:w-4 sm:h-6 rounded-[3px] bg-red-500 border border-white shadow rotate-[-12deg]" />
        <span className="absolute -translate-x-0.5 -translate-y-2 w-3.5 h-5 sm:w-4 sm:h-6 rounded-[3px] bg-blue-500 border border-white shadow rotate-[-4deg]" />
        <span className="absolute translate-x-1.5 -translate-y-0.5 w-3.5 h-5 sm:w-4 sm:h-6 rounded-[3px] bg-amber-400 border border-white shadow rotate-[6deg]" />
        <span className="absolute translate-x-2.5 translate-y-1 w-3.5 h-5 sm:w-4 sm:h-6 rounded-[3px] bg-emerald-500 border border-white shadow rotate-[14deg]" />
      </div>
    )
  }

  if (card.value === 'draw2') {
    return (
      <div className="relative flex items-center justify-center">
        <span
          className={`font-display font-bold tracking-tight text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)] ${
            isSmall ? 'text-lg' : 'text-2xl sm:text-3xl'
          }`}
        >
          +2
        </span>
      </div>
    )
  }

  if (card.value === 'skip') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${isSmall ? 'w-6 h-6' : 'w-9 h-9 sm:w-10 sm:h-10'} text-white drop-shadow`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
      >
        <circle cx="12" cy="12" r="8" />
        <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
      </svg>
    )
  }

  if (card.value === 'reverse') {
    return (
      <svg
        viewBox="0 0 24 24"
        className={`${isSmall ? 'w-6 h-6' : 'w-9 h-9 sm:w-10 sm:h-10'} text-white drop-shadow`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 7h10l-3-3" />
        <path d="M17 7l-3 3" />
        <path d="M17 17H7l3 3" />
        <path d="M7 17l3-3" />
      </svg>
    )
  }

  const needsUnderline = card.value === '6' || card.value === '9'

  return (
    <span
      className={`font-display font-bold text-white leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.45)] ${textSize} ${
        needsUnderline ? 'underline decoration-2 underline-offset-4' : ''
      }`}
    >
      {card.value}
    </span>
  )
}

export const UnoCardView: React.FC<UnoCardViewProps> = ({
  card,
  faceDown = false,
  size = 'md',
  playable = false,
  jumpIn = false,
  dimmed = false,
  highlighted = false,
  pairBadge,
  onPlayPair,
  onClick,
  className = '',
  style,
  ariaLabel,
}) => {
  const sizeCls = SIZE_CLASSES[size]

  if (faceDown || !card) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        style={style}
        aria-label={ariaLabel ?? 'UNO Card Back'}
        className={`relative select-none overflow-hidden border-white/90 bg-gradient-to-br from-slate-800 via-slate-900 to-black shadow-lg flex items-center justify-center transition-transform duration-150 ${sizeCls} ${
          onClick ? 'cursor-pointer active:scale-95 hover:-translate-y-0.5' : 'cursor-default'
        } ${className}`}
      >
        <div className="absolute inset-1 rounded-[inherit] border border-white/15" />
        <div className="w-[78%] h-[44%] rounded-full bg-gradient-to-br from-red-500 to-red-700 border border-white/75 -rotate-24 flex items-center justify-center shadow-inner">
          {size !== 'xs' && (
            <span className="font-display font-bold text-[10px] sm:text-xs tracking-wider text-amber-300 drop-shadow">
              UNO
            </span>
          )}
        </div>
      </button>
    )
  }

  const palette = COLOR_STYLES[card.color]
  const corner = getCornerLabel(card.value)
  const cornerSize = size === 'sm' ? 'text-[10px]' : 'text-xs sm:text-sm'

  return (
    <div style={style} className="relative shrink-0 group/card hover:z-30">
      <button
        type="button"
        onClick={onClick}
        disabled={!onClick}
        aria-label={ariaLabel ?? `${card.color} ${card.value}`}
        className={`group relative select-none overflow-hidden border-white shadow-xl flex items-center justify-center transition-all duration-150 ${sizeCls} ${palette.bg} ${palette.ring} ${
          jumpIn
            ? 'cursor-pointer ring-3 ring-fuchsia-400 -translate-y-2.5 hover:-translate-y-4 active:scale-95 shadow-fuchsia-500/45'
            : playable
              ? 'cursor-pointer ring-2 ring-amber-300/95 hover:-translate-y-3 sm:hover:-translate-y-4 active:scale-95 shadow-amber-400/30'
              : onClick
                ? 'cursor-pointer'
                : 'cursor-default'
        } ${dimmed && !jumpIn ? 'opacity-55 saturate-75' : ''} ${
          highlighted ? 'ring-4 ring-emerald-300 -translate-y-3 z-20 animate-pulse-ring' : ''
        } ${className}`}
      >
        {/* Subtle glossy sheen */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/25" />

        {/* Inner tilted UNO oval */}
        <div className="pointer-events-none absolute w-[84%] h-[68%] rounded-[50%] border-2 border-white/70 bg-black/15 -rotate-18" />

        {/* Top-left index */}
        <span
          className={`pointer-events-none absolute top-1 left-1.5 font-display font-bold text-white leading-none drop-shadow ${cornerSize}`}
        >
          {corner}
        </span>

        {/* Center symbol */}
        <div className="pointer-events-none relative z-10 flex items-center justify-center">
          <CenterSymbol card={card} size={size} />
        </div>

        {/* Bottom-right index */}
        <span
          className={`pointer-events-none absolute bottom-1 right-1.5 font-display font-bold text-white leading-none rotate-180 drop-shadow ${cornerSize}`}
        >
          {corner}
        </span>
      </button>

      {onPlayPair && pairBadge && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onPlayPair()
          }}
          className="absolute -top-2.5 right-0.5 z-20 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-300 to-orange-500 border border-white text-slate-950 font-display font-bold text-[10px] leading-none shadow-lg hover:scale-110 active:scale-95 cursor-pointer transition"
        >
          {pairBadge}
        </button>
      )}
    </div>
  )
}
