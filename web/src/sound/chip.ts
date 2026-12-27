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
const PLUCK = 0.03
const RELEASE = 0.01
/** What sounds after the end of a note, and how long the last of it takes to fade. */
const TAIL = 0.06
const LAST = 0.01
/** Notes that last tremble after this many seconds, this often in each, by so many halftones. */
const TREMBLES_AFTER = 0.35
const TREMBLES = 5.5
const DEPTH = 0.14
/** How loud everything may get before it is held back, where 1 is all there is. */
const ROOM = 0.8
/** Where the limit begins on its own scale, in decibels, and how firmly it holds. */
const LIMIT = -6
const FIRMLY = 20
/** The loudest that the last curve knows about. */
const WIDEST = 2
/** Where the music loses its high tones, in hertz. */
const BRIGHT = 6500
const DIM = 1800
/** The same between two tunes, so that one seems to walk off before the other comes near. */
const FAR = 1100
/** Notes to keep for the next time. Most of them come again within a few bars. */
const MOST_KEPT = 300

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

/** Points in one period of a wave. */
const POINTS = 2048
const periods = new Map<string, Float32Array>()

/** One period of a wave without the harmonics that a sampling rate has no room for. */
function period(wave: Exclude<Wave, 'noise'>, harmonics: number): Float32Array {
  const name = `${wave} ${harmonics}`
  let drawn = periods.get(name)
  if (!drawn) {
    const tones = wave === 'triangle' ? staircase() : pulse(WIDTHS[wave])
    drawn = new Float32Array(POINTS + 1)
    for (let n = 1; n < harmonics; n++) {
      for (let at = 0; at <= POINTS; at++) {
        drawn[at] = drawn[at]! + tones[n]! * Math.sin((2 * Math.PI * n * at) / POINTS)
      }
    }
    periods.set(name, drawn)
  }
  return drawn
}

let register: Float32Array | undefined

/**
 * Every sample of a sound, from its first to its last. Nothing is left to be worked out while
 * it plays, or a slow phone would fall behind and crackle.
 */
export function sampled(blip: Omit<Blip, 'at'>, rate: number): Float32Array<ArrayBuffer> {
  const { wave, lasts, pitch, to = pitch, loud, holds = 0.6, trembles } = blip
  const samples = new Float32Array(Math.ceil((lasts + TAIL) * rate))
  const noise = wave === 'noise'
  register ??= bits(2 ** 15 - 1)
  const room = Math.floor((0.45 * rate) / hertz(Math.max(pitch, to)))
  const shape = noise ? register : period(wave, Math.max(2, Math.min(HARMONICS, room)))
  const length = noise ? register.length : POINTS
  // The register runs faster for bright noise.
  const speed = (pitch: number) =>
    noise ? (2 ** ((pitch - 100) / 12) * 48000) / rate : (hertz(pitch) * POINTS) / rate

  const peak = loud * LEVEL[wave]
  let steady = speed(pitch)
  let point = 0
  for (let at = 0; at < samples.length; at++) {
    const now = at / rate
    let volume = Math.min(1, now / ATTACK)
    if (now > ATTACK) volume = holds + (1 - holds) * Math.exp((ATTACK - now) / PLUCK)
    if (now > lasts) volume *= Math.exp((lasts - now) / RELEASE)
    volume *= Math.min(1, (lasts + TAIL - now) / LAST)

    const before = Math.floor(point)
    const next = shape[(before + 1) % shape.length]!
    const value = shape[before]! + (point - before) * (next - shape[before]!)
    samples[at] = peak * volume * value

    // Pitches move slowly enough to look at them only now and then.
    if (at % 32 === 0) {
      let moved = pitch + (to - pitch) * Math.min(1, now / lasts)
      if (trembles && now > TREMBLES_AFTER) {
        moved += DEPTH * Math.sin(2 * Math.PI * TREMBLES * (now - TREMBLES_AFTER))
      }
      steady = speed(moved)
    }
    point = (point + steady) % length
  }
  return samples
}

const ratio = (decibels: number) => 10 ** (decibels / 20)

/** Leaves sounds alone, and bends only what the limit was too slow for. */
export function rounded(): Float32Array<ArrayBuffer> {
  const STEEP = 0.85
  const curve = new Float32Array(2049)
  return curve.map((_, at) => {
    const level = WIDEST * ((at / (curve.length - 1)) * 2 - 1)
    const over = Math.max(0, Math.abs(level) - STEEP)
    const room = 0.98 - STEEP
    return Math.sign(level) * (Math.min(Math.abs(level), STEEP) + room * Math.tanh(over / room))
  })
}

/** Everything that sounds goes through one of these. */
export class Chip {
  readonly music: GainNode
  readonly effects: GainNode
  /** Takes the edge off the music. */
  readonly #mellow: BiquadFilterNode
  #clear = BRIGHT
  readonly #all: GainNode
  readonly #kept = new Map<string, AudioBuffer>()

  constructor(readonly context: BaseAudioContext) {
    // The music never gets this far by itself. This is for a bang on top of everything, since
    // whatever holds sounds back also bends them.
    this.#all = context.createGain()
    const before = context.createGain()
    before.gain.value = ratio(LIMIT) / ROOM
    const limit = context.createDynamicsCompressor()
    limit.threshold.value = LIMIT
    limit.knee.value = 0
    limit.ratio.value = FIRMLY
    limit.attack.value = 0.003
    limit.release.value = 0.25
    // Browsers make up for what a limit takes away, even where it took nothing.
    const madeUp = ratio(-LIMIT * (1 - 1 / FIRMLY)) ** 0.6
    const after = context.createGain()
    after.gain.value = ROOM / ratio(LIMIT) / madeUp / WIDEST
    const round = context.createWaveShaper()
    round.curve = rounded()
    before.connect(limit).connect(after).connect(round).connect(this.#all)
    this.#all.connect(context.destination)
    this.#mellow = context.createBiquadFilter()
    this.#mellow.type = 'lowpass'
    this.#mellow.frequency.value = BRIGHT
    this.#mellow.connect(before)
    this.music = context.createGain()
    this.music.connect(this.#mellow)
    this.effects = context.createGain()
    this.effects.connect(before)
  }

  /** A clock that stops in the middle of a sound would end it with a crack. */
  fade(out: boolean) {
    this.#all.gain.setTargetAtTime(out ? 0 : 1, this.context.currentTime, 0.02)
  }

  /** Lets the music fade into the background, or come back. */
  soften(on: boolean) {
    this.#clear = on ? DIM : BRIGHT
    this.#mellow.frequency.setTargetAtTime(this.#clear, this.context.currentTime, 1.5)
  }

  /** The music is far away between two moments, and near again after them. */
  veil(from: number, until: number) {
    const { frequency } = this.#mellow
    frequency.setTargetAtTime(Math.min(FAR, this.#clear), from, (until - from) / 3)
    frequency.setTargetAtTime(this.#clear, until, 0.35)
  }

  play({ at, ...blip }: Blip, into: AudioNode) {
    const { context } = this
    const source = context.createBufferSource()
    source.buffer = this.#sound(blip)
    source.connect(into)
    // Between two samples, browsers would have to guess.
    const start = Math.ceil(Math.max(at, context.currentTime) * context.sampleRate)
    source.start(start / context.sampleRate)
    source.onended = () => source.disconnect()
  }

  #sound(blip: Omit<Blip, 'at'>): AudioBuffer {
    // Nobody hears a difference as small as this.
    const { lasts, loud } = blip
    const near = {
      ...blip,
      lasts: Math.round(lasts * 500) / 500,
      loud: Math.round(loud * 100) / 100,
    }
    const name = JSON.stringify(near)
    let sound = this.#kept.get(name)
    if (!sound) {
      const samples = sampled(near, this.context.sampleRate)
      sound = this.context.createBuffer(1, samples.length, this.context.sampleRate)
      sound.copyToChannel(samples, 0)
      if (this.#kept.size >= MOST_KEPT) this.#kept.clear()
      this.#kept.set(name, sound)
    }
    return sound
  }
}
