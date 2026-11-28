/**
 * Zero-External-Dependency Procedural Audio Synthesizer (Phase 2D.4)
 * 
 * Uses HTML5 Web Audio API to synthesize realistic acoustic contact sounds
 * for human clapping and high-five impacts without any external audio files,
 * network calls, or paid APIs.
 */

class InteractionAudioSynthesizer {
  constructor() {
    this.ctx = null
    this.lastClapTime = 0
    this.lastHighFiveTime = 0
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
  }

  /**
   * Synthesizes a natural, quiet acoustic hand clap (filtered noise + fleshy palm thump).
   */
  playClapSound(volume = 0.28) {
    this.init()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    if (now - this.lastClapTime < 0.12) return // throttle rapid triggering
    this.lastClapTime = now

    try {
      // 1. High-frequency palm slap (burst of bandpass-filtered noise)
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.045) // 45ms burst
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const output = noiseBuffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25))
      }

      const whiteNoise = this.ctx.createBufferSource()
      whiteNoise.buffer = noiseBuffer

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(1150, now)
      filter.Q.setValueAtTime(1.8, now)

      const slapGain = this.ctx.createGain()
      slapGain.gain.setValueAtTime(volume * 0.85, now)
      slapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)

      whiteNoise.connect(filter)
      filter.connect(slapGain)
      slapGain.connect(this.ctx.destination)

      whiteNoise.start(now)
      whiteNoise.stop(now + 0.05)

      // 2. Low-frequency fleshy body resonance (160 Hz decaying sine thump)
      const osc = this.ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(160, now)
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.04)

      const thumpGain = this.ctx.createGain()
      thumpGain.gain.setValueAtTime(volume * 0.65, now)
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04)

      osc.connect(thumpGain)
      thumpGain.connect(this.ctx.destination)

      osc.start(now)
      osc.stop(now + 0.045)
    } catch {
      // safe fallback on audio device errors
    }
  }

  /**
   * Synthesizes a crisp, resonant high-five impact (resonant bandpass pop + slap impulse).
   */
  playHighFiveSound(volume = 0.32) {
    this.init()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    if (now - this.lastHighFiveTime < 0.25) return
    this.lastHighFiveTime = now

    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.065) // 65ms snap
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const output = noiseBuffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3))
      }

      const whiteNoise = this.ctx.createBufferSource()
      whiteNoise.buffer = noiseBuffer

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(1550, now)
      filter.Q.setValueAtTime(2.2, now)

      const snapGain = this.ctx.createGain()
      snapGain.gain.setValueAtTime(volume, now)
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065)

      whiteNoise.connect(filter)
      filter.connect(snapGain)
      snapGain.connect(this.ctx.destination)

      whiteNoise.start(now)
      whiteNoise.stop(now + 0.07)

      // Low resonant pop
      const osc = this.ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.05)

      const popGain = this.ctx.createGain()
      popGain.gain.setValueAtTime(volume * 0.7, now)
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)

      osc.connect(popGain)
      popGain.connect(this.ctx.destination)

      osc.start(now)
      osc.stop(now + 0.055)
    } catch {
      // safe fallback
    }
  }
}

export const interactionAudio = new InteractionAudioSynthesizer()
