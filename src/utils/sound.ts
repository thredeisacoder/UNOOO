class SoundManager {
  private ctx: AudioContext | null = null
  public enabled = true

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext()
    if (!ctx) return

    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(freq, now)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  playCard() {
    this.playTone(520, 0.07, 'triangle', 0.08)
    this.playTone(760, 0.06, 'sine', 0.05, 0.025)
  }

  drawCard() {
    this.playTone(320, 0.08, 'sine', 0.06)
    this.playTone(260, 0.07, 'triangle', 0.04, 0.03)
  }

  actionCard() {
    this.playTone(440, 0.1, 'triangle', 0.09)
    this.playTone(660, 0.12, 'triangle', 0.08, 0.06)
  }

  unoShout() {
    this.playTone(587.33, 0.12, 'triangle', 0.1)
    this.playTone(880, 0.22, 'sawtooth', 0.06, 0.08)
  }

  penalty() {
    this.playTone(240, 0.12, 'sawtooth', 0.06)
    this.playTone(180, 0.18, 'sawtooth', 0.06, 0.09)
  }

  win() {
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'triangle', 0.09, idx * 0.09)
    })
  }

  yourTurn() {
    this.playTone(659.25, 0.08, 'sine', 0.05)
    this.playTone(880, 0.11, 'sine', 0.05, 0.06)
  }
}

export const sound = new SoundManager()
