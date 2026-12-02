import React, { useState } from 'react'
import { Bot, Check, Copy, Link2, LogOut, Play, Trash2, Users, Wifi } from 'lucide-react'
import { MAX_PLAYERS } from '../engine/unoEngine'
import type { ChatMessage, RoomSnapshot } from '../network/onlineRoom'
import { TEXT, type Lang } from '../i18n/translations'
import { ChatBox } from './ChatBox'

interface OnlineWaitingRoomProps {
  snapshot: RoomSnapshot
  myMemberId: string
  isHost: boolean
  lang: Lang
  chatMessages: ChatMessage[]
  onSendChat: (text: string) => void
  onAddBot: () => void
  onRemoveMember: (memberId: string) => void
  onStartMatch: () => void
  onLeave: () => void
}

export const OnlineWaitingRoom: React.FC<OnlineWaitingRoomProps> = ({
  snapshot,
  myMemberId,
  isHost,
  lang,
  chatMessages,
  onSendChat,
  onAddBot,
  onRemoveMember,
  onStartMatch,
  onLeave,
}) => {
  const t = TEXT[lang]
  const [copiedKind, setCopiedKind] = useState<'code' | 'link' | null>(null)

  const copyText = async (value: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKind(kind)
      window.setTimeout(() => setCopiedKind(null), 1800)
    } catch {
      // Fallback ignored
    }
  }

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${snapshot.roomCode}`
      : snapshot.roomCode

  const canStart = isHost && snapshot.members.length >= 2

  return (
    <div className="min-h-dvh felt-table text-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-slate-900/85 border border-white/15 p-5 sm:p-7 backdrop-blur-xl shadow-2xl space-y-5 animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <Wifi className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg sm:text-xl">{t.waitingRoom}</h1>
              <p className="text-xs text-slate-300">
                {snapshot.members.length}/{MAX_PLAYERS} {t.playersUnit}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeave}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-rose-500/20 border border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.leaveRoom}
          </button>
        </div>

        {/* Room Code Banner */}
        <div className="rounded-2xl bg-white/5 border border-amber-400/30 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              {t.roomCodeLabel}
            </div>
            <div className="font-display font-bold text-3xl tracking-[0.22em] text-amber-300">
              {snapshot.roomCode}
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void copyText(snapshot.roomCode, 'code')}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              {copiedKind === 'code' ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-amber-300" />
              )}
              {copiedKind === 'code' ? t.copied : t.copyCode}
            </button>

            <button
              type="button"
              onClick={() => void copyText(inviteUrl, 'link')}
              className="flex-1 sm:flex-initial px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-xs font-bold text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer transition"
            >
              {copiedKind === 'link' ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
              {copiedKind === 'link' ? t.copied : t.copyLink}
            </button>
          </div>
        </div>

        {/* Members List */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Users className="w-3.5 h-3.5 text-sky-300" />
              <span>
                {t.playersLabel} ({snapshot.members.length}/{MAX_PLAYERS})
              </span>
            </div>
            {isHost && snapshot.members.length < MAX_PLAYERS && (
              <button
                type="button"
                onClick={onAddBot}
                className="px-3 py-1.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
              >
                <Bot className="w-3.5 h-3.5" />
                {t.addBot}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
            {snapshot.members.map((member, idx) => {
              const isMe = member.id === myMemberId
              return (
                <div
                  key={member.id}
                  className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2 ${
                    isMe
                      ? 'bg-sky-500/15 border-sky-400/40'
                      : 'bg-white/5 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-bold text-slate-500 w-4">#{idx + 1}</span>
                    <span className="text-xl leading-none">{member.avatar}</span>
                    <span className="font-semibold text-sm truncate">{member.name}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {member.isHost && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold">
                        {t.hostBadge}
                      </span>
                    )}
                    {isMe && (
                      <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-300 text-[10px] font-bold">
                        {t.youBadge}
                      </span>
                    )}
                    {member.isAI && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-400/20 text-purple-200 text-[10px] font-bold">
                        {t.botBadge}
                      </span>
                    )}
                    {isHost && !member.isHost && (
                      <button
                        type="button"
                        onClick={() => onRemoveMember(member.id)}
                        aria-label={t.removeBot}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {snapshot.members.length >= 6 && (
          <p className="text-xs text-emerald-300/90 text-center">{t.deckDoubleNote}</p>
        )}

        {/* Waiting Room Chat */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
          <ChatBox messages={chatMessages} lang={lang} onSend={onSendChat} compact />
        </div>

        {/* Footer CTA */}
        {isHost ? (
          <div className="space-y-2">
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartMatch}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 hover:brightness-110 disabled:opacity-45 text-slate-950 font-display font-bold text-lg shadow-xl flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              {t.startGame}
            </button>
            {!canStart && (
              <p className="text-xs text-center text-slate-400">{t.needTwoPlayers}</p>
            )}
          </div>
        ) : (
          <div className="py-3 px-4 rounded-2xl bg-white/5 border border-white/10 text-center text-sm text-amber-200 font-medium">
            {t.waitingHostStart}
          </div>
        )}
      </div>
    </div>
  )
}
