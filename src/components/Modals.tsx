import React from 'react'
import { Award, Eye, RotateCcw, Skull, Trophy, X } from 'lucide-react'
import { CARD_COLORS } from '../engine/unoEngine'
import type { CardColor, GameState } from '../engine/types'
import { COLOR_NAMES, TEXT, type Lang } from '../i18n/translations'

const COLOR_BUTTON_CLASS: Record<CardColor, string> = {
  red: 'bg-gradient-to-br from-rose-500 to-red-700 hover:brightness-110 ring-red-300',
  blue: 'bg-gradient-to-br from-sky-500 to-indigo-700 hover:brightness-110 ring-sky-300',
  green: 'bg-gradient-to-br from-emerald-400 to-green-700 hover:brightness-110 ring-emerald-300',
  yellow: 'bg-gradient-to-br from-amber-300 to-orange-500 hover:brightness-110 ring-amber-200 text-slate-950',
}

export const ColorPickerModal: React.FC<{
  lang: Lang
  onPick: (color: CardColor) => void
}> = ({ lang, onPick }) => {
  const t = TEXT[lang]
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xs rounded-3xl bg-slate-900 border border-white/15 p-5 shadow-2xl animate-pop-in">
        <h2 className="font-display font-bold text-lg text-center mb-4">{t.chooseColor}</h2>
        <div className="grid grid-cols-2 gap-3">
          {CARD_COLORS.map((color, idx) => (
            <button
              key={color}
              type="button"
              onClick={() => onPick(color)}
              className={`btn-game h-20 rounded-2xl font-display font-bold text-base shadow-lg border-2 border-white/70 flex flex-col items-center justify-center transition cursor-pointer ${COLOR_BUTTON_CLASS[color]}`}
            >
              <span>{COLOR_NAMES[lang][color]}</span>
              <span className="text-[11px] opacity-75 font-sans">[{idx + 1}]</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export const SwapTargetModal: React.FC<{
  state: GameState
  lang: Lang
  onPick: (playerIndex: number) => void
}> = ({ state, lang, onPick }) => {
  const t = TEXT[lang]
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-5 shadow-2xl animate-pop-in">
        <h2 className="font-display font-bold text-lg text-center mb-4">{t.chooseSwap}</h2>
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {state.players.map((p, idx) => {
            if (idx === state.currentPlayerIndex || p.finishedRank !== null) return null
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onPick(idx)}
                className="w-full p-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 flex items-center justify-between transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl">{p.avatar}</span>
                  <span className="font-bold truncate">{p.name}</span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold shrink-0">
                  {p.hand.length} {p.hand.length === 1 ? t.card : t.cards}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export const PassHandoffOverlay: React.FC<{
  playerName: string
  avatar: string
  lang: Lang
  onReveal: () => void
}> = ({ playerName, avatar, lang, onReveal }) => {
  const t = TEXT[lang]
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-7 text-center shadow-2xl animate-pop-in">
        <div className="text-5xl mb-3">{avatar}</div>
        <p className="text-sm text-slate-300">{t.passHandoffTitle}</p>
        <h2 className="font-display font-bold text-2xl text-amber-400 mt-1 mb-3">{playerName}</h2>
        <p className="text-xs text-slate-400 leading-relaxed mb-6">{t.passHandoffDesc}</p>
        <button
          type="button"
          onClick={onReveal}
          className="btn-game w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 to-blue-600 text-white font-display font-bold text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <Eye className="w-5 h-5" />
          {t.revealHand}
        </button>
      </div>
    </div>
  )
}

export const VictoryModal: React.FC<{
  state: GameState
  lang: Lang
  canControlMatch: boolean
  onNextRound: () => void
  onPlayAgain: () => void
  onBackToLobby: () => void
}> = ({ state, lang, canControlMatch, onNextRound, onPlayAgain, onBackToLobby }) => {
  const t = TEXT[lang]
  const winner = state.winnerIndex !== null ? state.players[state.winnerIndex] : null
  const loser = state.loserIndex !== null ? state.players[state.loserIndex] : null
  const isMatchOver = state.status === 'match-over'

  // Order players by finishOrder first (1st..Last), then by remaining cards / score
  const rankedPlayers =
    state.finishOrder.length > 0
      ? state.finishOrder.map((idx) => state.players[idx])
      : [...state.players].sort((a, b) => a.hand.length - b.hand.length || b.score - a.score)

  const rankMedal = (rank: number, isLoser: boolean) => {
    if (isLoser) return '💀'
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-amber-400/35 p-6 shadow-2xl animate-pop-in">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/30 mb-3">
            {isMatchOver ? (
              <Trophy className="w-9 h-9 text-slate-950" />
            ) : (
              <Award className="w-9 h-9 text-slate-950" />
            )}
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            {isMatchOver ? t.matchWinner : `${t.roundWinner} #${state.roundNumber}`}
          </p>
          <h2 className="font-display font-bold text-2xl text-white mt-1">
            🥇 {winner?.avatar} {winner?.name}
          </h2>

          {loser && (
            <div className="mt-2.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-rose-500/20 border border-rose-400/50 text-rose-200 text-sm font-bold">
              <Skull className="w-4 h-4 text-rose-400" />
              <span>
                {t.lastPlaceLoser}: {loser.avatar} {loser.name} ({loser.hand.length} {t.cards})
              </span>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-2xl bg-white/5 border border-white/10 p-3.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            {t.scoreboard}
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {rankedPlayers.map((p, idx) => {
              const rank = p.finishedRank ?? idx + 1
              const isLoser = state.loserIndex !== null && p.id === state.players[state.loserIndex].id
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                    isLoser
                      ? 'bg-rose-500/15 border-rose-400/40'
                      : rank === 1
                        ? 'bg-amber-400/15 border-amber-300/40'
                        : 'bg-white/5 border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-sm font-bold w-7 text-center shrink-0">
                      {rankMedal(rank, isLoser)}
                    </span>
                    <span>{p.avatar}</span>
                    <span className="font-semibold text-sm truncate">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    {isLoser && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/25 text-rose-200 font-bold">
                        {p.hand.length} {t.cards}
                      </span>
                    )}
                    {state.config.targetScore > 0 && (
                      <span className="font-display font-bold text-amber-300">
                        {p.score} {t.pointsLabel}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          {canControlMatch ? (
            !isMatchOver ? (
              <button
                type="button"
                onClick={onNextRound}
                className="btn-game w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-green-600 text-slate-950 font-display font-bold text-base shadow-lg cursor-pointer hover:brightness-110 transition"
              >
                {t.nextRound}
              </button>
            ) : (
              <button
                type="button"
                onClick={onPlayAgain}
                className="btn-game w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-display font-bold text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer hover:brightness-110 transition"
              >
                <RotateCcw className="w-4 h-4" />
                {t.playAgain}
              </button>
            )
          ) : (
            <div className="py-2.5 px-4 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-amber-200">
              {t.waitingHostStart}
            </div>
          )}

          <button
            type="button"
            onClick={onBackToLobby}
            className="w-full py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition cursor-pointer"
          >
            {t.backToLobby}
          </button>
        </div>
      </div>
    </div>
  )
}

export const RulesModal: React.FC<{
  lang: Lang
  onClose: () => void
}> = ({ lang, onClose }) => {
  const t = TEXT[lang]
  const items =
    lang === 'vi'
      ? [
          'Hỗ trợ 2–12 người chơi (từ 6 người trở lên tự động dùng 2 bộ bài 216 lá).',
          'Chế độ Tìm người về bét: Khi có người hết bài (Về Nhất), các người còn lại tiếp tục đánh để tìm ra người cuối cùng giữ bài (Về Bét).',
          'Đánh lá bài trùng MÀU hoặc trùng SỐ / KÝ HIỆU với lá trên cùng ở giữa bàn.',
          'Lá Đổi màu (Wild) đánh được mọi lúc; lá +4 đổi màu và cộng dồn nếu bật luật (+2 chồng +2; +4 chồng +2 hoặc +4).',
          'Khi còn 1–2 lá, hãy bấm HÔ UNO! Nếu quên, đối thủ có thể Bắt bài khiến bạn bị phạt +2 lá.',
        ]
      : [
          'Supports 2–12 players (6+ players automatically use a double 216-card deck).',
          'Play to Last Place: When a player empties their hand, remaining players continue until only 1 person is left (Last Place).',
          'Play a card matching the active COLOR or NUMBER / SYMBOL of the top discard card.',
          'Wild works anytime; +4 changes color and stacks if enabled (+2 on +2; +4 on +2 or +4).',
          'Press SHOUT UNO! when down to 1–2 cards. If you forget, opponents can Catch you for +2 penalty cards!',
        ]

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-white/15 p-5 sm:p-6 shadow-2xl animate-pop-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-xl">{t.rulesTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <ul className="space-y-2.5 text-sm text-slate-200 leading-relaxed">
          {items.map((line, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-400">{t.shortcutsHint}</p>
      </div>
    </div>
  )
}
