/**
 * A sound chip like the one in an old console: pulse waves of three widths, a
 * triangle with steps, and noise from a shift register.
 */

export type Wave = 'thin' | 'quarter' | 'square' | 'triangle' | 'noise'

export interface Blip {
  wave: Wave
  /** Seconds from the start. */
  at: number
  /** Seconds from the start of the note to its end. */
  lasts: number
  /** A MIDI note, where 69 is the A at 440 Hz. For noise, how bright it is. */
  pitch: number
  /** The pitch it glides to. */
  to?: number
  /** About 1 for the loudest. */
  loud: number
  /** The part of its loudness that a note keeps after the pluck. */
  holds?: number
  /** Trembles once it has lasted for a while. */
  trembles?: boolean
  /** Halftones that take turns, too fast to be told apart. */
  above?: number[]
}

export const hertz = (pitch: number) => 440 * 2 ** ((pitch - 69) / 12)

const WIDTHS = { thin: 1 / 8, quarter: 1 / 4, square: 1 / 2 }
/** Above this many, the tones of an old chip only add hiss. */
const HARMONICS = 40
/** Pulses are much louder than a triangle that is just as high. */
const LEVEL: Record<Wave, number> = {
  thin: 0.44,
  quarter: 0.37,
  square: 0.33,
  triangle: 1.1,
  noise: 0.44,
}

/** Short enough to sound like a pluck, and too long to click. */
const ATTACK = 0.004
const PLUCK = 0.09
const RELEASE = 0.03
/** How long each note of a chord lasts before the next has its turn. */
const TURN = 1 / 45
/** The loudest that sounds may add up to before they are bent back. */
const WIDEST = 3

/** The harmonics of a pulse that is up for some `width` of the time. */
export function pulse(width: number): Float32Array<ArrayBuffer> {
  const tones = new Float32Array(HARMONICS)
  for (let n = 1; n < HARMONICS; n++) tones[n] = (4 / (n * Math.PI)) * Math.sin(Math.PI * n * width)
  return tones
}

/** The harmonics of a triangle drawn in 32 steps, which gives it a soft buzz. */
export function staircase(): Float32Array<ArrayBuffer> {
  const STEPS = 32
  const level = (step: number) => {
    const at = (step + 8) % STEPS
    return (at < 16 ? at : 31 - at) / 7.5 - 1
  }
  const tones = new Float32Array(HARMONICS)
  for (let n = 1; n < HARMONICS; n++) {
    // Each level is held for a whole step, which weakens the high tones.
    const half = (Math.PI * n) / STEPS
    const held = Math.sin(half) / half
    for (let step = 0; step < STEPS; step++) {
      // The middle of each step, so that the wave starts at zero.
      const angle = half * (2 * step + 1)
      tones[n] = tones[n]! + (2 / STEPS) * held * level(step) * Math.sin(angle)
    }
  }
  return tones
}

/** Bits as an old console made them: each new one is made from two others. */
export function bits(length: number): Float32Array<ArrayBuffer> {
  const noise = new Float32Array(length)
  let register = 1
  for (let at = 0; at < length; at++) {
    register = (register >> 1) | (((register ^ (register >> 1)) & 1) << 14)
    noise[at] = register & 1 ? 1 : -1
  }
  return noise
}

/** Leaves quiet sounds alone, and bends whatever would be too loud for a loudspeaker. */
export function rounded(): Float32Array<ArrayBuffer> {
  const STEEP = 0.7
  const curve = new Float32Array(2049)
  return curve.map((_, at) => {
    const level = WIDEST * ((at / (curve.length - 1)) * 2 - 1)
    const over = Math.max(0, Math.abs(level) - STEEP)
    const room = 0.95 - STEEP
    return Math.sign(level) * (Math.min(Math.abs(level), STEEP) + room * Math.tanh(over / room))
  })
}

/** Everything that sounds goes through one of these. */
export class Chip {
  readonly music: GainNode
  readonly effects: GainNode
  /** Takes the edge off the music. */
  readonly #mellow: BiquadFilterNode
  readonly #waves: Record<Exclude<Wave, 'noise'>, PeriodicWave>
  readonly #noise: AudioBuffer

  constructor(readonly context: BaseAudioContext) {
    const wave = (tones: Float32Array<ArrayBuffer>) =>
      context.createPeriodicWave(new Float32Array(HARMONICS), tones, {
        disableNormalization: true,
      })
    this.#waves = {
      thin: wave(pulse(WIDTHS.thin)),
      quarter: wave(pulse(WIDTHS.quarter)),
      square: wave(pulse(WIDTHS.square)),
      triangle: wave(staircase()),
    }
    const register = bits(2 ** 15 - 1)
    this.#noise = context.createBuffer(1, register.length, context.sampleRate)
    this.#noise.copyToChannel(register, 0)

    // Keeps many sounds at once from crackling.
    const limit = context.createDynamicsCompressor()
    limit.threshold.value = -12
    limit.ratio.value = 14
    limit.attack.value = 0.002
    limit.release.value = 0.15
    // Browsers make up for what a limit takes away, even where it took nothing.
    const headroom = context.createGain()
    headroom.gain.value = 0.7 / WIDEST
    const round = context.createWaveShaper()
    round.curve = rounded()
    limit.connect(headroom).connect(round).connect(context.destination)
    this.#mellow = context.createBiquadFilter()
    this.#mellow.type = 'lowpass'
    this.#mellow.frequency.value = BRIGHT
    this.#mellow.connect(limit)
    this.music = context.createGain()
    this.music.connect(this.#mellow)
    this.effects = context.createGain()
    this.effects.connect(limit)
  }

  /** Lets the music fade into the background, or come back. */
  soften(on: boolean) {
    this.#mellow.frequency.setTargetAtTime(on ? DIM : BRIGHT, this.context.currentTime, 1.5)
  }

  play(blip: Blip, into: AudioNode) {
    const { wave, at, lasts, pitch, to, loud, holds = 0.6, trembles, above } = blip
    const { context } = this
    const start = Math.max(at, context.currentTime)
    const end = start + lasts
    const peak = loud * LEVEL[wave]

    const volume = context.createGain()
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(peak, start + ATTACK)
    volume.gain.setTargetAtTime(peak * holds, start + ATTACK, PLUCK / 3)
    volume.gain.setTargetAtTime(0, end, RELEASE / 3)
    volume.connect(into)

    const source = wave === 'noise' ? this.#hiss(pitch, to, start, end) : this.#tone(wave)
    if (source instanceof OscillatorNode) {
      source.frequency.setValueAtTime(hertz(pitch), start)
      if (to !== undefined) source.frequency.exponentialRampToValueAtTime(hertz(to), end)
      if (above) {
        for (let turn = 1; start + turn * TURN < end; turn++) {
          const next = pitch + above[turn % above.length]!
          source.frequency.setValueAtTime(hertz(next), start + turn * TURN)
        }
      }
      if (trembles && lasts > TREMBLES_AFTER) this.#tremble(source, start + TREMBLES_AFTER, end)
    }
    source.connect(volume)
    source.start(start)
    source.stop(end + RELEASE * 2)
    source.onended = () => volume.disconnect()
  }

  #tone(wave: Exclude<Wave, 'noise'>) {
    const tone = this.context.createOscillator()
    tone.setPeriodicWave(this.#waves[wave])
    return tone
  }

  /** The register runs faster for bright noise. */
  #hiss(pitch: number, to: number | undefined, start: number, end: number) {
    const hiss = this.context.createBufferSource()
    hiss.buffer = this.#noise
    hiss.loop = true
    const speed = (pitch: number) => 2 ** ((pitch - 100) / 12)
    hiss.playbackRate.setValueAtTime(speed(pitch), start)
    if (to !== undefined) hiss.playbackRate.exponentialRampToValueAtTime(speed(to), end)
    return hiss
  }

  #tremble(tone: OscillatorNode, start: number, end: number) {
    const wave = this.context.createOscillator()
    const depth = this.context.createGain()
    wave.frequency.value = 5.5
    depth.gain.value = 14
    wave.connect(depth).connect(tone.detune)
    wave.start(start)
    wave.stop(end + RELEASE * 2)
  }
}

/** Where the music loses its high tones, in hertz. */
const BRIGHT = 6500
const DIM = 1800
const TREMBLES_AFTER = 0.35
