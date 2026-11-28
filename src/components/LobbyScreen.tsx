import React from 'react'
import {
  Bot,
  Flame,
  Gauge,
  Globe,
  HelpCircle,
  KeyRound,
  Minus,
  Play,
  Plus,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react'
import { HUMAN_AVATARS, MAX_PLAYERS, MIN_PLAYERS } from '../engine/unoEngine'
import type { AIDifficulty, GameConfig, GameMode, GameSpeed } from '../engine/types'
import { normalizeRoomCode } from '../network/onlineRoom'
import { TEXT, type Lang } from '../i18n/translations'
import { UnoCardView } from './UnoCardView'

interface LobbyScreenProps {
  config: GameConfig
  lang: Lang
  soundEnabled: boolean
  myAvatar: string
  joinCode: string
  onlineBusy: boolean
  onlineError: string | null
  onChangeConfig: (next: GameConfig) => void
  onChangeAvatar: (avatar: string) => void
  onChangeJoinCode: (code: string) => void
  onToggleLang: () => void
  onToggleSound: () => void
  onOpenRules: () => void
  onStartLocal: () => void
  onCreateOnlineRoom: () => void
  onJoinOnlineRoom: () => void
}

const QUICK_COUNTS = [2, 4, 6, 8, 10, 12]

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  config,
  lang,
  soundEnabled,
  myAvatar,
  joinCode,
  onlineBusy,
  onlineError,
  onChangeConfig,
  onChangeAvatar,
  onChangeJoinCode,
  onToggleLang,
  onToggleSound,
  onOpenRules,
  onStartLocal,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
}) => {
  const t = TEXT[lang]

  const setMode = (mode: GameMode) => {
    const defaultNames =
      mode === 'pass-and-play'
        ? Array.from({ length: 12 }, (_, i) =>
            config.playerNames[i] && !config.playerNames[i].startsWith('Bot ')
              ? config.playerNames[i]
              : `${lang === 'vi' ? 'Người chơi' : 'Player'} ${i + 1}`
          )
        : [
            config.playerNames[0] || (lang === 'vi' ? 'Bạn' : 'You'),
            ...config.playerNames.slice(1),
          ]
    onChangeConfig({ ...config, mode, playerNames: defaultNames })
  }

  const updateName = (index: number, value: string) => {
    const names = [...config.playerNames]
    names[index] = value
    onChangeConfig({ ...config, playerNames: names })
  }

  const setPlayerCount = (count: number) => {
    const clamped = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, count))
    onChangeConfig({ ...config, playerCount: clamped })
  }

  const editableNameCount = config.mode === 'pass-and-play' ? config.playerCount : 1

  return (
    <div className="min-h-dvh felt-table text-white flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-4 pt-4 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-amber-500 flex items-center justify-center shadow-lg shadow-red-600/30 border border-white/20">
            <span className="font-display font-bold text-sm tracking-tight text-white">UNO</span>
          </div>
          <div>
            <h1 className="font-display font-bold text-xl sm:text-2xl leading-none tracking-tight">
              UNO <span className="text-amber-400">Arena</span>
            </h1>
            <p className="text-xs text-slate-300/80">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? t.soundOn : t.soundOff}
            className="btn-game p-2.5 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 transition cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="btn-game px-3 py-2 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-sky-300" />
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label={t.rulesTitle}
            className="btn-game p-2.5 rounded-xl bg-gradient-to-b from-slate-700/90 to-slate-900/95 hover:brightness-110 border border-white/15 transition cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-amber-300" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-4 sm:py-5 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Mode + Player Profile */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative overflow-hidden rounded-3xl bg-white/5 border border-white/10 p-5 backdrop-blur-md shadow-2xl">
              <div className="flex items-center justify-center gap-2 py-2">
                <UnoCardView
                  card={{ id: 'demo-1', color: 'red', value: 'draw2' }}
                  size="sm"
                  className="-rotate-12 translate-y-2"
                />
                <UnoCardView
                  card={{ id: 'demo-2', color: 'wild', value: 'wild4' }}
                  size="md"
                  className="z-10 shadow-2xl animate-float-slow"
                />
                <UnoCardView
                  card={{ id: 'demo-3', color: 'blue', value: 'reverse' }}
                  size="sm"
                  className="rotate-12 translate-y-2"
                />
              </div>

              <div className="mt-4 space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block">
                  {t.modeLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('ai')}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      config.mode === 'ai'
                        ? 'bg-amber-400/15 border-amber-400 text-white shadow-lg shadow-amber-500/10'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Bot className="w-4 h-4 text-amber-400 mb-1" />
                    <div className="font-bold text-xs sm:text-sm leading-tight">{t.modeAI}</div>
                    <div className="text-[10px] text-slate-300/75 leading-snug mt-0.5 hidden sm:block">
                      {t.modeAIDesc}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('pass-and-play')}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      config.mode === 'pass-and-play'
                        ? 'bg-sky-400/15 border-sky-400 text-white shadow-lg shadow-sky-500/10'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Users className="w-4 h-4 text-sky-400 mb-1" />
                    <div className="font-bold text-xs sm:text-sm leading-tight">{t.modePass}</div>
                    <div className="text-[10px] text-slate-300/75 leading-snug mt-0.5 hidden sm:block">
                      {t.modePassDesc}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('online')}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      config.mode === 'online'
                        ? 'bg-emerald-400/15 border-emerald-400 text-white shadow-lg shadow-emerald-500/10'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Wifi className="w-4 h-4 text-emerald-400 mb-1" />
                    <div className="font-bold text-xs sm:text-sm leading-tight">{t.modeOnline}</div>
                    <div className="text-[10px] text-slate-300/75 leading-snug mt-0.5 hidden sm:block">
                      {t.modeOnlineDesc}
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Name & Avatar Card */}
            <div className="rounded-3xl bg-white/5 border border-white/10 p-4 sm:p-5 backdrop-blur-md space-y-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block">
                {config.mode === 'pass-and-play' ? t.playerNamesLabel : t.yourNameLabel}
              </label>

              {config.mode !== 'pass-and-play' && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {HUMAN_AVATARS.slice(0, 8).map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => onChangeAvatar(av)}
                      className={`w-9 h-9 rounded-xl text-lg flex items-center justify-center border transition cursor-pointer ${
                        myAvatar === av
                          ? 'bg-amber-400/25 border-amber-400 scale-110'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                {Array.from({ length: editableNameCount }).map((_, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={16}
                    value={config.playerNames[idx] ?? ''}
                    onChange={(e) => updateName(idx, e.target.value)}
                    placeholder={`${lang === 'vi' ? 'Người chơi' : 'Player'} ${idx + 1}`}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-900/70 border border-white/15 text-sm font-medium text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Right: Settings + Online Room / Start */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl bg-white/5 border border-white/10 p-5 backdrop-blur-md space-y-4">
              {/* Online Mode Actions */}
              {config.mode === 'online' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-base text-emerald-300">
                          {t.createRoom}
                        </div>
                        <p className="text-xs text-slate-300/80">{t.roomCapacity}</p>
                      </div>
                      <Wifi className="w-5 h-5 text-emerald-300" />
                    </div>
                    <button
                      type="button"
                      disabled={onlineBusy}
                      onClick={onCreateOnlineRoom}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-display font-bold text-base shadow-lg cursor-pointer transition"
                    >
                      {onlineBusy ? t.connecting : t.createRoom}
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-400/30 space-y-3">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-sky-300">
                      <KeyRound className="w-4 h-4" />
                      <span>{t.joinRoom}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        maxLength={6}
                        value={joinCode}
                        onChange={(e) => onChangeJoinCode(normalizeRoomCode(e.target.value))}
                        placeholder={t.roomCodePlaceholder}
                        className="flex-1 px-4 py-3 rounded-xl bg-slate-950/80 border border-white/20 text-base font-display font-bold tracking-[0.25em] uppercase text-center sm:text-left text-amber-300 placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
                      />
                      <button
                        type="button"
                        disabled={onlineBusy || joinCode.length < 6}
                        onClick={onJoinOnlineRoom}
                        className="px-5 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-50 text-slate-950 font-display font-bold text-sm cursor-pointer transition shrink-0"
                      >
                        {onlineBusy ? t.connecting : t.joinRoomBtn}
                      </button>
                    </div>
                  </div>

                  {onlineError && (
                    <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-400/40 text-xs sm:text-sm text-rose-200 font-medium">
                      {onlineError}
                    </div>
                  )}
                </div>
              ) : (
                /* Local Player Count (2–12) */
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80">
                      {t.playersLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPlayerCount(config.playerCount - 1)}
                        disabled={config.playerCount <= MIN_PLAYERS}
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[68px] text-center font-display font-bold text-sm text-amber-300">
                        {config.playerCount} {t.playersUnit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPlayerCount(config.playerCount + 1)}
                        disabled={config.playerCount >= MAX_PLAYERS}
                        className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {QUICK_COUNTS.map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPlayerCount(count)}
                        className={`py-2 rounded-xl font-bold text-xs sm:text-sm border transition cursor-pointer ${
                          config.playerCount === count
                            ? 'bg-white text-slate-950 border-white shadow'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                  {config.playerCount >= 6 && (
                    <p className="text-[11px] text-emerald-300/90 mt-1.5">{t.deckDoubleNote}</p>
                  )}
                </div>
              )}

              {/* Speed & Difficulty / Target Score */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 flex items-center gap-1.5 mb-2">
                    <Gauge className="w-3.5 h-3.5 text-sky-300" />
                    {t.speedLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'slow', label: t.speedSlow },
                        { id: 'medium', label: t.speedMedium },
                        { id: 'fast', label: t.speedFast },
                      ] as { id: GameSpeed; label: string }[]
                    ).map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, speed: sp.id })}
                        className={`py-2 rounded-xl font-bold text-xs border transition cursor-pointer ${
                          config.speed === sp.id
                            ? 'bg-sky-400 text-slate-950 border-sky-300 shadow'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>

                {config.mode !== 'pass-and-play' ? (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block mb-2">
                      {t.difficultyLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'easy', label: t.diffEasy },
                          { id: 'medium', label: t.diffMedium },
                          { id: 'hard', label: t.diffHard },
                        ] as { id: AIDifficulty; label: string }[]
                      ).map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => onChangeConfig({ ...config, difficulty: lvl.id })}
                          className={`py-2 rounded-xl font-bold text-xs border transition cursor-pointer ${
                            config.difficulty === lvl.id
                              ? 'bg-amber-400 text-slate-950 border-amber-300 shadow'
                              : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block mb-2">
                      {t.targetScoreLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 0, label: t.quickMatch },
                        { val: 200, label: `200 ${t.pointsLabel}` },
                        { val: 500, label: `500 ${t.pointsLabel}` },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => onChangeConfig({ ...config, targetScore: opt.val })}
                          className={`py-2 px-1 rounded-xl font-bold text-xs border transition cursor-pointer ${
                            config.targetScore === opt.val
                              ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow'
                              : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {config.mode !== 'pass-and-play' && (
                <div>
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block mb-2">
                    {t.targetScoreLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 0, label: t.quickMatch },
                      { val: 200, label: `200 ${t.pointsLabel}` },
                      { val: 500, label: `500 ${t.pointsLabel}` },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, targetScore: opt.val })}
                        className={`py-2 rounded-xl font-bold text-xs sm:text-sm border transition cursor-pointer ${
                          config.targetScore === opt.val
                            ? 'bg-emerald-400 text-slate-950 border-emerald-300 shadow'
                            : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Finish Mode: Play to Last Place vs First Winner */}
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300/80 block mb-2">
                  {t.finishModeLabel}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, finishMode: 'last-place' })}
                    className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm border transition cursor-pointer ${
                      config.finishMode === 'last-place'
                        ? 'bg-rose-400 text-slate-950 border-rose-200 shadow'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    💀 {t.finishLastPlace}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, finishMode: 'first-winner' })}
                    className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm border transition cursor-pointer ${
                      config.finishMode === 'first-winner'
                        ? 'bg-amber-400 text-slate-950 border-amber-200 shadow'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    🏆 {t.finishFirstWinner}
                  </button>
                </div>
              </div>

              {/* House Rules */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300/80">
                    {t.houseRulesLabel}
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    {
                      key: 'stacking' as const,
                      title: t.ruleStacking,
                      desc: t.ruleStackingDesc,
                    },
                    {
                      key: 'drawUntilPlayable' as const,
                      title: t.ruleDrawUntil,
                      desc: t.ruleDrawUntilDesc,
                    },
                    {
                      key: 'sevenZero' as const,
                      title: t.ruleSevenZero,
                      desc: t.ruleSevenZeroDesc,
                    },
                    {
                      key: 'jumpIn' as const,
                      title: t.ruleJumpIn,
                      desc: t.ruleJumpInDesc,
                    },
                    {
                      key: 'playPairs' as const,
                      title: t.rulePlayPairs,
                      desc: t.rulePlayPairsDesc,
                    },
                  ].map((rule) => {
                    const enabled = config.rules[rule.key]
                    return (
                      <button
                        key={rule.key}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            rules: { ...config.rules, [rule.key]: !enabled },
                          })
                        }
                        className={`w-full p-2.5 sm:p-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                          enabled
                            ? 'bg-emerald-500/15 border-emerald-400/50'
                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-sm text-white">{rule.title}</div>
                          <div className="text-xs text-slate-300/75">{rule.desc}</div>
                        </div>
                        <div
                          className={`w-11 h-6 rounded-full p-0.5 transition shrink-0 ${
                            enabled ? 'bg-emerald-400' : 'bg-slate-700'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Start CTA for Offline / Pass & Play */}
              {config.mode !== 'online' && (
                <button
                  type="button"
                  onClick={onStartLocal}
                  className="btn-game w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 hover:brightness-110 border border-amber-200/70 text-slate-950 font-display font-bold text-lg shadow-xl shadow-orange-500/30 flex items-center justify-center gap-2.5 transition cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-slate-950" />
                  {t.startGame}
                  <Sparkles className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
