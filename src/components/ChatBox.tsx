import React, { useEffect, useRef, useState } from 'react'
import { GripHorizontal, MessageCircle, Send, X } from 'lucide-react'
import type { ChatMessage } from '../network/onlineRoom'
import { TEXT, type Lang } from '../i18n/translations'

export const ChatBox: React.FC<{
  messages: ChatMessage[]
  lang: Lang
  onSend: (text: string) => void
  onClose?: () => void
  compact?: boolean
  dragHeaderProps?: React.HTMLAttributes<HTMLDivElement>
  showGrip?: boolean
}> = ({
  messages,
  lang,
  onSend,
  onClose,
  compact = false,
  dragHeaderProps,
  showGrip = false,
}) => {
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
      <div
        {...dragHeaderProps}
        className={`flex items-center justify-between mb-2 ${
          showGrip
            ? 'cursor-grab active:cursor-grabbing touch-none select-none pb-1.5 border-b border-white/10'
            : ''
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
          {showGrip && <GripHorizontal className="w-4 h-4 text-slate-400" />}
          <MessageCircle className="w-3.5 h-3.5" />
          <span>{t.chatTitle}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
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
          compact ? 'max-h-28' : 'max-h-52'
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
          onPointerDown={(e) => e.stopPropagation()}
          placeholder={t.chatPlaceholder}
          className="select-text flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-950/85 border border-white/15 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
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

export const DraggableChatPopup: React.FC<{
  messages: ChatMessage[]
  lang: Lang
  onSend: (text: string) => void
  onClose: () => void
}> = ({ messages, lang, onSend, onClose }) => {
  const boxRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef<{
    dragging: boolean
    startX: number
    startY: number
    originX: number
    originY: number
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  })

  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 16, y: 60 }
    const width = Math.min(320, window.innerWidth * 0.92)
    return {
      x: Math.max(12, window.innerWidth - width - 16),
      y: 60,
    }
  })

  const clampPos = (x: number, y: number) => {
    if (typeof window === 'undefined') return { x, y }
    const rect = boxRef.current?.getBoundingClientRect()
    const w = rect?.width ?? Math.min(320, window.innerWidth * 0.92)
    const h = rect?.height ?? 320
    return {
      x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - w - 8)),
      y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - h - 8)),
    }
  }

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return
      const dx = e.clientX - dragStateRef.current.startX
      const dy = e.clientY - dragStateRef.current.startY
      setPos(clampPos(dragStateRef.current.originX + dx, dragStateRef.current.originY + dy))
    }

    const onPointerUp = () => {
      dragStateRef.current.dragging = false
    }

    const onResize = () => {
      setPos((curr) => clampPos(curr.x, curr.y))
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  const onHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
    }
  }

  return (
    <div
      ref={boxRef}
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      className="select-text fixed z-50 w-80 max-w-[92vw] rounded-2xl bg-slate-900/95 border border-sky-400/45 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl animate-pop-in"
    >
      <ChatBox
        messages={messages}
        lang={lang}
        onSend={onSend}
        onClose={onClose}
        showGrip
        dragHeaderProps={{ onPointerDown: onHeaderPointerDown }}
      />
    </div>
  )
}
