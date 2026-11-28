/**
 * Environmental Audio System for Chapter 1: Retro Auditorium
 * Uses the Web Audio API to procedurally synthesize authentic theater acoustics,
 * orchestral opening themes, footstep sound effects, key pickups, and door unlocking sounds.
 * Fully compliant with browser autoplay policies.
 */

class EnvironmentalAudioManager {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.musicGain = null
    this.sfxGain = null
    this.isMuted = false
    this.masterVol = 0.8
    this.musicVol = 0.65
    this.sfxVol = 0.75
    this.currentMusicNodes = []
    this.isMusicPlaying = false
    this.rainAmbienceNode = null
    this.isRainPlaying = false
    this.footstepTimer = 0
  }

  init() {
    if (this.ctx || typeof window === 'undefined') return
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) return

    this.ctx = new AudioContext()

    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVol, this.ctx.currentTime)

    this.musicGain = this.ctx.createGain()
    this.musicGain.gain.setValueAtTime(this.musicVol, this.ctx.currentTime)

    this.sfxGain = this.ctx.createGain()
    this.sfxGain.gain.setValueAtTime(this.sfxVol, this.ctx.currentTime)

    this.musicGain.connect(this.masterGain)
    this.sfxGain.connect(this.masterGain)
    this.masterGain.connect(this.ctx.destination)
  }

  ensureContext() {
    if (!this.ctx) this.init()
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        this.ctx.resume().catch(() => {})
      } catch {}
    }
  }

  setMuted(muted) {
    this.isMuted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVol, this.ctx.currentTime, 0.05)
    }
  }

  setMasterVolume(val) {
    this.masterVol = Math.max(0, Math.min(1, val))
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.masterVol, this.ctx.currentTime, 0.05)
    }
  }

  setMusicVolume(val) {
    this.musicVol = Math.max(0, Math.min(1, val))
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.05)
    }
  }

  setSfxVolume(val) {
    this.sfxVol = Math.max(0, Math.min(1, val))
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.05)
    }
  }

  /**
   * Plays cinematic 1920s orchestral auditorium theme with rich warm brass and strings progression.
   */
  playCinematicOpeningMusic() {
    this.ensureContext()
    if (!this.ctx) return
    this.stopMusic()

    this.isMusicPlaying = true
    const now = this.ctx.currentTime

    // Warm vintage theater chord progression: Dm -> Bb -> Gm7 -> A7sus4 -> Dmaj9
    const chordProgressions = [
      { root: 146.83, notes: [146.83, 220.0, 261.63, 349.23], dur: 4.0 }, // D minor
      { root: 116.54, notes: [116.54, 233.08, 293.66, 349.23], dur: 4.0 }, // Bb major
      { root: 98.0,   notes: [98.0, 196.0, 293.66, 349.23, 440.0], dur: 4.5 }, // Gm7
      { root: 110.0,  notes: [110.0, 220.0, 293.66, 329.63, 440.0], dur: 4.5 }, // A7sus4
      { root: 146.83, notes: [146.83, 220.0, 277.18, 329.63, 440.0, 554.37], dur: 8.0 } // Dmaj9 (glorious golden resolution)
    ]

    let timeCursor = now + 0.1

    chordProgressions.forEach(({ notes, dur }) => {
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator()
        const noteGain = this.ctx.createGain()
        const filter = this.ctx.createBiquadFilter()

        // Vintage warm analog character: mix of saw and warm triangle
        osc.type = idx === 0 ? 'sine' : (idx % 2 === 0 ? 'triangle' : 'sawtooth')
        osc.frequency.setValueAtTime(freq, timeCursor)
        // Gentle vibrato
        osc.frequency.setTargetAtTime(freq * (1 + (Math.sin(idx) * 0.003)), timeCursor + 1.0, 0.8)

        // Warm theater acoustic low-pass filter
        filter.type = 'lowpass'
        filter.frequency.setValueAtTime(800 + idx * 250, timeCursor)

        const baseGain = (0.18 / Math.sqrt(notes.length)) * (idx === 0 ? 1.4 : 1.0)
        noteGain.gain.setValueAtTime(0.001, timeCursor)
        noteGain.gain.exponentialRampToValueAtTime(baseGain, timeCursor + 0.8)
        noteGain.gain.exponentialRampToValueAtTime(0.001, timeCursor + dur)

        osc.connect(filter)
        filter.connect(noteGain)
        noteGain.connect(this.musicGain)

        osc.start(timeCursor)
        osc.stop(timeCursor + dur)

        this.currentMusicNodes.push(osc, noteGain, filter)
      })
      timeCursor += dur - 0.5 // Smooth chord crossfade
    })
  }

  stopMusic() {
    this.currentMusicNodes.forEach((node) => {
      try {
        if (node.stop) node.stop()
        if (node.disconnect) node.disconnect()
      } catch (_) {}
    })
    this.currentMusicNodes = []
    this.isMusicPlaying = false
  }

  /**
   * Continuous subtle room tone: quiet vintage auditorium acoustic resonance.
   */
  startAuditoriumAmbience() {
    this.ensureContext()
    if (!this.ctx) return

    const bufferSize = this.ctx.sampleRate * 2
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
    const output = noiseBuffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.02
    }

    const whiteNoise = this.ctx.createBufferSource()
    whiteNoise.buffer = noiseBuffer
    whiteNoise.loop = true

    const bandpass = this.ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.setValueAtTime(180, this.ctx.currentTime)
    bandpass.Q.setValueAtTime(1.5, this.ctx.currentTime)

    const ambGain = this.ctx.createGain()
    ambGain.gain.setValueAtTime(0.06, this.ctx.currentTime)

    whiteNoise.connect(bandpass)
    bandpass.connect(ambGain)
    ambGain.connect(this.sfxGain)

    whiteNoise.start()
    this.currentMusicNodes.push(whiteNoise, ambGain)
  }

  /**
   * Sound of wooden stage footsteps.
   */
  playWoodenFootstep(volume = 1.0) {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(95 + Math.random() * 30, now)
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.09)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(320, now)

    const stepGain = 0.22 * volume
    gain.gain.setValueAtTime(stepGain, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 0.12)
  }

  /**
   * Key discovery: magical golden resonance chime.
   */
  playKeyPickup() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const notes = [587.33, 880.0, 1174.66, 1760.0] // D5, A5, D6, A6 bell arpeggio

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.08)

      gain.gain.setValueAtTime(0.001, now + idx * 0.08)
      gain.gain.exponentialRampToValueAtTime(0.35, now + idx * 0.08 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 1.2)

      osc.connect(gain)
      gain.connect(this.sfxGain)

      osc.start(now + idx * 0.08)
      osc.stop(now + idx * 0.08 + 1.3)
    })
  }

  /**
   * Heavy antique brass lock tumbler mechanism turning and unlatching.
   */
  playDoorUnlock() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime

    // Key insertion click
    const osc1 = this.ctx.createOscillator()
    const gain1 = this.ctx.createGain()
    osc1.type = 'sawtooth'
    osc1.frequency.setValueAtTime(650, now)
    osc1.frequency.exponentialRampToValueAtTime(180, now + 0.08)
    gain1.gain.setValueAtTime(0.4, now)
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
    osc1.connect(gain1)
    gain1.connect(this.sfxGain)
    osc1.start(now)
    osc1.stop(now + 0.1)

    // Heavy brass tumbler slide
    const osc2 = this.ctx.createOscillator()
    const gain2 = this.ctx.createGain()
    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(140, now + 0.12)
    osc2.frequency.exponentialRampToValueAtTime(260, now + 0.28)
    gain2.gain.setValueAtTime(0.35, now + 0.12)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35)
    osc2.connect(gain2)
    gain2.connect(this.sfxGain)
    osc2.start(now + 0.12)
    osc2.stop(now + 0.36)
  }

  /**
   * Heavy vintage wooden door creaking open smoothly.
   */
  playDoorOpen() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()

    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(80, now)
    osc.frequency.linearRampToValueAtTime(115, now + 0.6)
    osc.frequency.linearRampToValueAtTime(90, now + 1.2)

    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(240, now)
    filter.Q.setValueAtTime(3.0, now)

    gain.gain.setValueAtTime(0.01, now)
    gain.gain.exponentialRampToValueAtTime(0.28, now + 0.3)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 1.4)
  }

  /**
   * Chapter 1 completion fanfare.
   */
  playChapterCompletion() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const trumpetNotes = [293.66, 369.99, 440.0, 587.33] // D4, F#4, A4, D5

    trumpetNotes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      const startT = now + idx * 0.14
      const dur = idx === trumpetNotes.length - 1 ? 2.5 : 0.35

      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, startT)

      gain.gain.setValueAtTime(0.001, startT)
      gain.gain.exponentialRampToValueAtTime(0.3, startT + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.001, startT + dur)

      osc.connect(gain)
      gain.connect(this.sfxGain)

      osc.start(startT)
      osc.stop(startT + dur + 0.1)
    })
  }

  /**
   * Living Audience: Multi-layered applause and cheering synthesis (Web Audio API).
   */
  playAudienceApplause(durationSec = 6.0) {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const bufferSize = Math.floor(this.ctx.sampleRate * Math.min(durationSec, 8.0))
    const noiseBuffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate)

    for (let ch = 0; ch < 2; ch++) {
      const data = noiseBuffer.getChannelData(ch)
      for (let i = 0; i < bufferSize; i++) {
        // Multi-rate burst modulation simulating overlapping handclaps
        const t = i / this.ctx.sampleRate
        const clapBurst = (Math.sin(t * 26 + ch * 1.5) * 0.5 + 0.5) *
                          (Math.sin(t * 37 + ch * 0.8) * 0.5 + 0.5) *
                          (Math.sin(t * 19 + ch * 2.2) * 0.5 + 0.5)
        const white = Math.random() * 2 - 1
        data[i] = white * (0.12 + 0.88 * clapBurst)
      }
    }

    const noiseSource = this.ctx.createBufferSource()
    noiseSource.buffer = noiseBuffer

    // Bandpass filter centered on crisp handclap resonance (~1100 Hz)
    const bandpass = this.ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.setValueAtTime(1050, now)
    bandpass.Q.setValueAtTime(1.2, now)

    // Dynamic gain envelope: swells in, sustains with enthusiasm, fades out
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.38, now + 0.6)
    gain.gain.setValueAtTime(0.38, now + durationSec * 0.65)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec)

    noiseSource.connect(bandpass)
    bandpass.connect(gain)
    gain.connect(this.sfxGain)

    noiseSource.start(now)
    noiseSource.stop(now + durationSec + 0.1)
  }

  /**
   * Sound chime accompanying speech lines.
   */
  playSpeechChime(speaker = 'creator') {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    const baseFreq = speaker === 'creator' ? 440 : 554.37 // A4 or C#5
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.08)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.08, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

    osc.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 0.2)
  }

  /**
   * Wet pavement footstep audio with subtle surface water squelch (Phase 3B)
   */
  playWetFootstep(volume = 1.0) {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime

    // 1. Low impact thud
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(110 + Math.random() * 25, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.08)

    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(400, now)

    const stepGain = 0.18 * volume
    gain.gain.setValueAtTime(stepGain, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.10)

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 0.11)

    // 2. High-frequency water droplet splash
    const noiseLen = 0.06
    const noiseBuffer = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * noiseLen), this.ctx.sampleRate)
    const out = noiseBuffer.getChannelData(0)
    for (let i = 0; i < out.length; i++) {
      out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (out.length * 0.25))
    }

    const noiseSource = this.ctx.createBufferSource()
    noiseSource.buffer = noiseBuffer

    const splashFilter = this.ctx.createBiquadFilter()
    splashFilter.type = 'bandpass'
    splashFilter.frequency.setValueAtTime(2400 + Math.random() * 400, now)
    splashFilter.Q.setValueAtTime(2.2, now)

    const splashGain = this.ctx.createGain()
    splashGain.gain.setValueAtTime(0.08 * volume, now)
    splashGain.gain.exponentialRampToValueAtTime(0.001, now + noiseLen)

    noiseSource.connect(splashFilter)
    splashFilter.connect(splashGain)
    splashGain.connect(this.sfxGain)

    noiseSource.start(now)
  }

  /**
   * Continuous gentle city rain ambience bed with soft droplet impact textures
   */
  playCityRainAmbience() {
    this.ensureContext()
    if (!this.ctx || this.isRainPlaying) return

    this.isRainPlaying = true
    const bufferSize = this.ctx.sampleRate * 4 // 4-second loop
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate)

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      let lastVal = 0
      for (let i = 0; i < bufferSize; i++) {
        // Brown/pink noise integration for soft continuous rain sound
        const white = Math.random() * 2 - 1
        lastVal = (lastVal + (0.025 * white)) / 1.02
        data[i] = lastVal * 1.8
      }
    }

    const rainSource = this.ctx.createBufferSource()
    rainSource.buffer = buffer
    rainSource.loop = true

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(1400, this.ctx.currentTime)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 1.2)

    rainSource.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    rainSource.start()
    this.rainAmbienceNode = { source: rainSource, gain }
  }

  /**
   * Stops city rain ambience smoothly
   */
  stopRainAmbience() {
    if (this.rainAmbienceNode && this.ctx) {
      try {
        const now = this.ctx.currentTime
        this.rainAmbienceNode.gain.gain.setTargetAtTime(0.001, now, 0.5)
        setTimeout(() => {
          try {
            this.rainAmbienceNode.source.stop()
            this.rainAmbienceNode = null
          } catch {}
        }, 600)
      } catch {}
    }
    this.isRainPlaying = false
  }

  /**
   * Memory discovery chime
   */
  playMemoryChime() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const chord = [392.0, 493.88, 587.33, 783.99] // G4, B4, D5, G5
    chord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.06)

      gain.gain.setValueAtTime(0.001, now + idx * 0.06)
      gain.gain.exponentialRampToValueAtTime(0.24, now + idx * 0.06 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 1.4)

      osc.connect(gain)
      gain.connect(this.sfxGain)

      osc.start(now + idx * 0.06)
      osc.stop(now + idx * 0.06 + 1.5)
    })
  }

  /**
   * Forest breeze, rustling leaves & ambient bird call soundscape (Phase 3C)
   */
  playForestAmbience() {
    this.ensureContext()
    if (!this.ctx || this.isForestPlaying) return

    this.isForestPlaying = true
    const bufferSize = this.ctx.sampleRate * 4
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate)

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch)
      let lastVal = 0
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1
        lastVal = (lastVal + (0.015 * white)) / 1.015
        data[i] = lastVal * 1.2
      }
    }

    const windSource = this.ctx.createBufferSource()
    windSource.buffer = buffer
    windSource.loop = true

    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(450, this.ctx.currentTime)
    filter.Q.setValueAtTime(0.8, this.ctx.currentTime)

    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, this.ctx.currentTime)
    gain.gain.linearRampToValueAtTime(0.14, this.ctx.currentTime + 1.5)

    windSource.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    windSource.start()
    this.forestAmbienceNode = { source: windSource, gain }
  }

  stopForestAmbience() {
    if (this.forestAmbienceNode && this.ctx) {
      try {
        const now = this.ctx.currentTime
        this.forestAmbienceNode.gain.gain.setTargetAtTime(0.001, now, 0.5)
        setTimeout(() => {
          try {
            this.forestAmbienceNode.source.stop()
            this.forestAmbienceNode = null
          } catch {}
        }, 600)
      } catch {}
    }
    this.isForestPlaying = false
  }

  /**
   * Peaceful wolf howl vocalization (Phase 3C)
   */
  playWolfHowl() {
    this.ensureContext()
    if (!this.ctx) return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    // Smooth pitch envelope: begins at 220Hz, glides to 440Hz, then gently rests at 330Hz
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.8)
    osc.frequency.exponentialRampToValueAtTime(330, now + 2.2)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.2, now + 0.4)
    gain.gain.linearRampToValueAtTime(0.18, now + 1.4)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4)

    osc.connect(gain)
    gain.connect(this.sfxGain)

    osc.start(now)
    osc.stop(now + 2.5)
  }

  // ===========================================================================
  // COASTAL & UNDERWATER AUDIO SUITE (Phase 3D)
  // ===========================================================================

  /**
   * Plays gentle ocean surf waves and coastal sea breeze
   */
  playBeachAmbience() {
    if (!this.ctx || this.isBeachPlaying) return
    this.isBeachPlaying = true

    try {
      const bufferSize = this.ctx.sampleRate * 4
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.4
      }

      const noiseSource = this.ctx.createBufferSource()
      noiseSource.buffer = buffer
      noiseSource.loop = true

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(320, this.ctx.currentTime)

      // Slow wave modulation
      const lfo = this.ctx.createOscillator()
      lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime) // 8 second wave cycle
      const lfoGain = this.ctx.createGain()
      lfoGain.gain.setValueAtTime(180, this.ctx.currentTime)
      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)
      lfo.start()

      const gain = this.ctx.createGain()
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.28, this.ctx.currentTime + 2.0)

      noiseSource.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)
      noiseSource.start()

      this.beachAmbienceNode = { source: noiseSource, lfo, gain }
    } catch {}
  }

  stopBeachAmbience() {
    if (!this.isBeachPlaying) return
    try {
      if (this.beachAmbienceNode) {
        const now = this.ctx.currentTime
        this.beachAmbienceNode.gain.gain.linearRampToValueAtTime(0.001, now + 1.2)
        setTimeout(() => {
          try {
            this.beachAmbienceNode.source.stop()
            this.beachAmbienceNode.lfo.stop()
          } catch {}
        }, 1300)
      }
    } catch {}
    this.isBeachPlaying = false
  }

  /**
   * Plays realistic water entry splash on diving into the ocean
   */
  playWaterSplash() {
    if (!this.ctx) return
    try {
      const now = this.ctx.currentTime
      const bufferSize = this.ctx.sampleRate * 0.8
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.7
      }

      const noise = this.ctx.createBufferSource()
      noise.buffer = buffer

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(800, now)
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.6)

      const gain = this.ctx.createGain()
      gain.gain.setValueAtTime(0.65, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7)

      noise.connect(filter)
      filter.connect(gain)
      gain.connect(this.sfxGain)

      noise.start(now)
      noise.stop(now + 0.8)
    } catch {}
  }

  /**
   * Plays muffled deep sea ocean rumble and rising bubble texture
   */
  playUnderwaterAmbience() {
    if (!this.ctx || this.isUnderwaterPlaying) return
    this.isUnderwaterPlaying = true

    try {
      // 1. Deep rumble sub-bass
      const osc = this.ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(55, this.ctx.currentTime)

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(160, this.ctx.currentTime)

      const gain = this.ctx.createGain()
      gain.gain.setValueAtTime(0.001, this.ctx.currentTime)
      gain.gain.linearRampToValueAtTime(0.35, this.ctx.currentTime + 1.5)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)
      osc.start()

      this.underwaterAmbienceNode = { osc, gain }
    } catch {}
  }

  stopUnderwaterAmbience() {
    if (!this.isUnderwaterPlaying) return
    try {
      if (this.underwaterAmbienceNode) {
        const now = this.ctx.currentTime
        this.underwaterAmbienceNode.gain.gain.linearRampToValueAtTime(0.001, now + 1.0)
        setTimeout(() => {
          try {
            this.underwaterAmbienceNode.osc.stop()
          } catch {}
        }, 1100)
      }
    } catch {}
    this.isUnderwaterPlaying = false
  }

  /**
   * Plays light magical bubble shimmer for squirrel companion bubble
   */
  playBubbleChime() {
    if (!this.ctx) return
    try {
      const now = this.ctx.currentTime
      const freqs = [659.25, 880.0, 1174.66, 1760.0] // E5, A5, D6, A6
      freqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + idx * 0.05)
        gain.gain.setValueAtTime(0.08, now + idx * 0.05)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.6)
        osc.connect(gain)
        gain.connect(this.sfxGain)
        osc.start(now + idx * 0.05)
        osc.stop(now + idx * 0.05 + 0.65)
      })
    } catch {}
  }

  /**
   * Plays gentle wooden boat hull creak
   */
  playBoatCreak() {
    if (!this.ctx) return
    try {
      const now = this.ctx.currentTime
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(80, now)
      osc.frequency.linearRampToValueAtTime(95, now + 0.4)
      osc.frequency.linearRampToValueAtTime(75, now + 0.8)

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(220, now)

      gain.gain.setValueAtTime(0.001, now)
      gain.gain.linearRampToValueAtTime(0.08, now + 0.2)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85)

      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.9)
    } catch {}
  }

  /**
   * Chapter 6: Royal Arrival Fanfare (Phase 3F)
   * Triumphant brass-toned arpeggio welcoming the King to Harur.
   */
  playRoyalArrivalMusic() {
    if (!this.ctx) return
    try {
      this.init()
      const now = this.ctx.currentTime
      const notes = [
        { f: 261.63, t: 0.0, d: 0.35 }, // C4
        { f: 329.63, t: 0.35, d: 0.35 }, // E4
        { f: 392.00, t: 0.70, d: 0.50 }, // G4
        { f: 523.25, t: 1.20, d: 1.20 }, // C5
        { f: 659.25, t: 1.70, d: 1.60 }  // E5
      ]
      notes.forEach(({ f, t, d }) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(f, now + t)
        gain.gain.setValueAtTime(0.001, now + t)
        gain.gain.linearRampToValueAtTime(0.12, now + t + 0.06)
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d)
        osc.connect(gain)
        gain.connect(this.musicGain)
        osc.start(now + t)
        osc.stop(now + t + d + 0.05)
      })
    } catch {}
  }

  /**
   * Chapter 6: Fountain water spray ambience
   */
  playFountainAmbience() {
    if (!this.ctx || this.fountainNode) return
    try {
      this.init()
      const bufferSize = this.ctx.sampleRate * 2
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1
      }
      const noise = this.ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime)
      filter.Q.setValueAtTime(1.2, this.ctx.currentTime)

      const gain = this.ctx.createGain()
      gain.gain.setValueAtTime(0.04, this.ctx.currentTime)

      noise.connect(filter)
      filter.connect(gain)
      gain.connect(this.ambientGain)
      noise.start(0)

      this.fountainNode = { source: noise, gain }
    } catch {}
  }

  stopFountainAmbience() {
    if (this.fountainNode?.source) {
      try {
        this.fountainNode.source.stop()
      } catch {}
      this.fountainNode = null
    }
  }

  /**
   * Chapter 6: Birthday Grand Celebration Music
   */
  playBirthdayCelebrationMusic() {
    if (!this.ctx) return
    try {
      this.init()
      const now = this.ctx.currentTime
      // Royal celebratory motif
      const notes = [
        { f: 523.25, t: 0.0, d: 0.3 },
        { f: 523.25, t: 0.35, d: 0.2 },
        { f: 587.33, t: 0.6, d: 0.5 },
        { f: 523.25, t: 1.15, d: 0.5 },
        { f: 698.46, t: 1.7, d: 0.5 },
        { f: 659.25, t: 2.25, d: 1.0 },
        { f: 523.25, t: 3.3, d: 0.3 },
        { f: 523.25, t: 3.65, d: 0.2 },
        { f: 587.33, t: 3.9, d: 0.5 },
        { f: 523.25, t: 4.45, d: 0.5 },
        { f: 783.99, t: 5.0, d: 0.5 },
        { f: 698.46, t: 5.55, d: 1.2 }
      ]
      notes.forEach(({ f, t, d }) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(f, now + t)
        gain.gain.setValueAtTime(0.001, now + t)
        gain.gain.linearRampToValueAtTime(0.14, now + t + 0.05)
        gain.gain.exponentialRampToValueAtTime(0.001, now + t + d)
        osc.connect(gain)
        gain.connect(this.musicGain)
        osc.start(now + t)
        osc.stop(now + t + d + 0.05)
      })
    } catch {}
  }

  /**
   * Chapter 6: Cake Cutting Chime
   */
  playCakeCuttingChime() {
    if (!this.ctx) return
    try {
      this.init()
      const now = this.ctx.currentTime
      const arpeggio = [523.25, 659.25, 783.99, 1046.50, 1318.51, 1567.98]
      arpeggio.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now + idx * 0.07)
        gain.gain.setValueAtTime(0.001, now + idx * 0.07)
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.07 + 0.04)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.75)
        osc.connect(gain)
        gain.connect(this.sfxGain)
        osc.start(now + idx * 0.07)
        osc.stop(now + idx * 0.07 + 0.8)
      })
    } catch {}
  }

  /**
   * Chapter 6: Fireworks Explosion Sound Effect
   */
  playFireworksBurst() {
    if (!this.ctx) return
    try {
      this.init()
      const now = this.ctx.currentTime

      // 1. Low bass thud (concussive boom)
      const osc = this.ctx.createOscillator()
      const oscGain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(140, now)
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4)
      oscGain.gain.setValueAtTime(0.25, now)
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5)
      osc.connect(oscGain)
      oscGain.connect(this.sfxGain)
      osc.start(now)
      osc.stop(now + 0.55)

      // 2. High sizzle / crackle
      const bufferSize = this.ctx.sampleRate * 0.6
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.25))
      }
      const noise = this.ctx.createBufferSource()
      noise.buffer = buffer
      const filter = this.ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(2000, now)
      const noiseGain = this.ctx.createGain()
      noiseGain.gain.setValueAtTime(0.12, now)
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58)

      noise.connect(filter)
      filter.connect(noiseGain)
      noiseGain.connect(this.sfxGain)
      noise.start(now)
    } catch {}
  }
}

export const environmentalAudio = new EnvironmentalAudioManager()
