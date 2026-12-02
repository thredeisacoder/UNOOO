import React, { useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, X } from 'lucide-react'
import type { ChatMessage } from '../network/onlineRoom'
import { TEXT, type Lang } from '../i18n/translations'

export const ChatBox: React.FC<{
  messages: ChatMessage[]
  lang: Lang
  onSend: (text: string) => void
  onClose?: () => void
  compact?: boolean
}> = ({ messages, lang, onSend, onClose, compact = false }) => {
  const t = TEXT[lang]
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages.length])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = draft.trim()
    if (!clean) return
    onSend(clean)
    setDraft('')
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{t.chatTitle}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="p-1 rounded-lg bg-white/10 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div
        ref={listRef}
        className={`overflow-y-auto pr-1 space-y-1.5 text-xs ${
          compact ? 'max-h-28' : 'max-h-56'
        }`}
      >
        {messages.length === 0 ? (
          <p className="text-slate-400 italic py-3 text-center">{t.chatEmpty}</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="px-2.5 py-1.5 rounded-xl bg-white/6 border border-white/8 flex items-start gap-2"
            >
              <span className="text-sm leading-none mt-0.5 shrink-0">{msg.senderAvatar}</span>
              <div className="min-w-0 flex-1">
                <span className="font-bold text-amber-300 mr-1.5">{msg.senderName}:</span>
                <span className="text-slate-100 break-words">{msg.text}</span>
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={submit} className="mt-2.5 flex items-center gap-1.5">
        <input
          type="text"
          maxLength={140}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.chatPlaceholder}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950/85 border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="btn-game px-3 py-2 rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 disabled:opacity-45 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t.chatSend}</span>
        </button>
      </form>
    </div>
  )
}
