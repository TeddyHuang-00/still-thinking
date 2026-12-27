/**
 * Writes the music, one bar at a time. Every page makes its tune by a rule of its own,
 * and the band grows with the game. The same seed gives the same music again.
 */
import type { GameId } from '../engine/protocol'
import type { Wave } from './chip'
import { keyOf, white } from './scale'

export type Page = GameId | 'progress'

/** All that the music knows of the game. */
export interface Scene {
  page: Page
  /** How many games are open. Each brings another voice. */
  games: number
  /** How many agents work on this page. Each plays a note of the pattern behind the tune. */
  agents: number
  generation: number
  turbo: boolean
  /** Whether the player has touched nothing for a while. */
  calm: boolean
}

export type Voice =
  'lead' | 'echo' | 'harmony' | 'answer' | 'pattern' | 'chord' | 'bass' | 'kick' | 'snare' | 'hat'

export interface Note {
  voice: Voice
  /** Sixteenths from the start of the bar. An echo may come after its end. */
  step: number
  steps: number
  /** A MIDI note. */
  pitch: number
  loud: number
}

/** A note of a tune, counted in white keys from the home of its page. */
interface Tone {
  step: number
  steps: number
  at: number
}

type Random = () => number
/** Makes up two bars. */
type Tune = (random: Random) => Tone[]

export const STEPS = 16
/** Bars until the chords come round again, and a part of the piece is over. */
const PART = 8
/** Bars until a page begins another piece: twice the verse, the chorus, and the band. */
export const PIECE = PART * 4

interface Style {
  /** The note that everything comes back to, in white keys from middle C. */
  home: number
  /** Quarter notes in a minute. */
  tempo: number
  wave: Wave
  /** A round of chords for the verse and one for the chorus, in white keys from home. */
  chords: [verse: number[], chorus: number[]]
  tune: Tune
  /** What the bass plays once there are drums: the root, the fifth or the octave. */
  bass: string
  kick: string
  snare: string
}

const pick = <Item>(items: readonly Item[], random: Random) =>
  items[Math.floor(random() * items.length)]!

const within = (low: number, high: number, at: number) => Math.min(high, Math.max(low, at))

/** One careful step after the other, with silence in between. */
const probing: Tune = (random) => {
  let at = pick([2, 4], random)
  return [0, 3, 6, 10, 12, 16, 19, 22, 24, 28]
    .filter((step) => step % 16 === 0 || random() < 0.55)
    .map((step) => {
      const tone = { step, steps: 2, at }
      at = within(-1, 8, at + pick([-2, -1, 1, 2, 3], random))
      return tone
    })
}

/** Two of the same become a higher one that lasts twice as long. */
const doubling: Tune = (random) => {
  const from = pick([0, 1, 2], random)
  const second = from + pick([-1, 1, 2], random)
  return [from, second].flatMap((at, bar) => [
    { step: bar * STEPS, steps: 2, at },
    { step: bar * STEPS + 2, steps: 2, at },
    { step: bar * STEPS + 4, steps: 4, at: at + 2 },
    { step: bar * STEPS + 8, steps: 7, at: at + 4 },
  ])
}

/** The disk that moves next in a tower, where 1 is the smallest. */
export const disk = (move: number) => 1 + Math.log2(move & -move)

/** Follows the disks of a tower: the largest ones are the lowest, and come seldom. */
const stacking: Tune = (random) => {
  const top = pick([6, 7, 8], random)
  return Array.from({ length: STEPS }, (_, at) => ({
    step: at * 2,
    steps: 2,
    at: top - 2 * (disk(at + 1) - 1),
  })).filter(({ step }) => step % 8 === 0 || random() < 0.85)
}

/** Goes on and on without a leap, and turns around now and then. */
const crawling: Tune = (random) => {
  let at = pick([0, 2, 4], random)
  let way = pick([-1, 1], random)
  return Array.from({ length: STEPS }, (_, index) => {
    const tone = { step: index * 2, steps: 2, at }
    if (random() < 0.3 || at + way > 8 || at + way < -2) way = -way
    at += way
    return tone
  }).filter(({ step }) => step % 8 === 0 || random() < 0.88)
}

/** Nine notes, of which none comes twice. */
const placing: Tune = (random) => {
  const left = [-1, 0, 1, 2, 3, 4, 5, 6, 7]
  let at = pick([0, 2, 4], random)
  return [0, 3, 6, 8, 11, 14, 16, 20, 24].map((step, index, steps) => {
    left.sort((a, b) => Math.abs(a - at) - Math.abs(b - at))
    ;[at] = left.splice(Math.floor(random() * Math.min(4, left.length)), 1) as [number]
    return { step, steps: (steps[index + 1] ?? 30) - step, at }
  })
}

/** Runs up and down without a break. */
const flowing: Tune = (random) => {
  let at = pick([0, 2, 4], random)
  let way = pick([-2, 2], random)
  let step = 0
  const lengths = [0, 1].flatMap(() =>
    pick(
      [
        [2, 2, 2, 2, 4, 4],
        [4, 2, 2, 4, 4],
        [2, 2, 4, 2, 2, 4],
      ],
      random,
    ),
  )
  return lengths.map((steps) => {
    const tone = { step, steps, at }
    step += steps
    if (at + way > 9 || at + way < -3 || random() < 0.15) way = -way
    at += way
    return tone
  })
}

/** Blocks of equal notes with gaps between them, like a clue. */
const blocking: Tune = (random) => {
  const tones: Tone[] = []
  let square = 0
  while (square < STEPS - 1) {
    const at = pick([0, 1, 2, 4, 5, 7], random)
    const block = Math.min(pick([1, 1, 2, 2, 3, 4], random), STEPS - square)
    for (let index = 0; index < block; index++) {
      tones.push({ step: (square + index) * 2, steps: index === block - 1 ? 3 : 1, at })
    }
    square += block + pick([1, 1, 2], random)
  }
  return tones
}

/** Slow, like the evening after a day of work. */
const resting: Tune = (random) => [
  { step: 0, steps: 8, at: pick([2, 4, 7], random) },
  { step: 8, steps: 8, at: pick([1, 4, 5], random) },
  { step: 16, steps: 14, at: pick([2, 4, 6], random) },
]

export const styles: Record<Page, Style> = {
  mines: {
    home: 1,
    tempo: 88,
    wave: 'quarter',
    chords: [
      [0, 3, 0, 6],
      [5, 6, 3, 0],
    ],
    tune: probing,
    bass: 'r.....5...r...8.',
    kick: 'x.....x...x.....',
    snare: '........x.......',
  },
  merge: {
    home: -3,
    tempo: 100,
    wave: 'square',
    chords: [
      [0, 6, 3, 0],
      [3, 4, 0, 6],
    ],
    tune: doubling,
    bass: 'r..r..r.5..5..8.',
    kick: 'x.....x.x.......',
    snare: '....x.......x...',
  },
  tower: {
    home: -2,
    tempo: 96,
    wave: 'thin',
    chords: [
      [0, 5, 2, 6],
      [3, 6, 2, 4],
    ],
    tune: stacking,
    bass: 'r...8...r...8...',
    kick: 'x.......x.......',
    snare: '....x.......x...',
  },
  snake: {
    home: 2,
    tempo: 126,
    wave: 'square',
    chords: [
      [0, 0, 5, 6],
      [3, 1, 6, 0],
    ],
    tune: crawling,
    bass: 'r.r.8.r.r.r.8.5.',
    kick: 'x...x...x...x...',
    snare: '....x.......x..x',
  },
  sudoku: {
    home: 3,
    tempo: 80,
    wave: 'quarter',
    chords: [
      [0, 1, 0, 4],
      [2, 5, 1, 4],
    ],
    tune: placing,
    bass: 'r.......5.....8.',
    kick: 'x.........x.....',
    snare: '........x.......',
  },
  pipes: {
    home: 0,
    tempo: 108,
    wave: 'quarter',
    chords: [
      [0, 4, 5, 3],
      [3, 4, 2, 5],
    ],
    tune: flowing,
    bass: 'r...5.8...r.5...',
    kick: 'x.....x...x.....',
    snare: '....x.......x...',
  },
  nonogram: {
    home: -1,
    tempo: 76,
    wave: 'thin',
    chords: [
      [6, 4, 1, 3],
      [2, 6, 4, 5],
    ],
    tune: blocking,
    bass: 'r.....r...5.....',
    kick: 'x.........x.....',
    snare: '........x......x',
  },
  progress: {
    home: 0,
    tempo: 72,
    wave: 'triangle',
    chords: [
      [3, 4, 2, 5],
      [1, 4, 0, 0],
    ],
    tune: resting,
    bass: 'r.......5.......',
    kick: 'x...............',
    snare: '........x.......',
  },
}

/** A stream of numbers that depends on nothing but the words given. */
export function stream(...from: (string | number)[]): Random {
  let state = 2166136261
  for (const letter of from.join(' ')) {
    state = Math.imul(state ^ letter.charCodeAt(0), 16777619)
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32
  }
}

/** Moves a note into a chord. A neighbour always belongs to it. */
export function fit(at: number, chord: number): number {
  const belongs = (at: number) => [0, 2, 4].includes((((at - chord) % 7) + 7) % 7)
  return [at, at - 1, at + 1].find(belongs)!
}

/** Spreads some notes over a bar as evenly as they go. */
export const spread = (notes: number) =>
  Array.from({ length: STEPS }, (_, step) => step).filter((step) => (step * notes) % STEPS < notes)

/** Notes that agents play in a bar. Beyond eight of them, it takes ever more for another. */
export const crowd = (agents: number) =>
  agents <= 8 ? agents : Math.min(STEPS, 8 + Math.floor(3 * Math.log2(agents / 8)))

/** Beats in a minute. */
export const tempo = ({ page, turbo }: Scene) => styles[page].tempo * (turbo ? 1.15 : 1)

/** How much later every other sixteenth comes. Only some generations swing. */
export const swing = ({ generation }: Scene) => (generation % 2 === 0 ? 0.22 : 0)

/** Waiting for an answer: three equal notes, as after the name of the game. */
const DOTS: Tone[] = [24, 26, 28].map((step) => ({ step, steps: 1, at: 4 }))

/** The tune in one bar, of a part that has four phrases of two bars. */
function sing(scene: Scene, seed: number, bar: number, chorus: boolean): Tone[] {
  const { tune } = styles[scene.page]
  const phrase = Math.floor((bar % PART) / 2)
  // The verse is heard twice before anything else comes.
  const piece = Math.floor(bar / PIECE)
  const phraseOf = (number: number) =>
    tune(stream(seed, scene.page, piece, chorus ? 'chorus' : 'verse', number))
  const second = bar % 2 === 1
  const tones = phraseOf(phrase === 1 ? 1 : 0)
  // The last phrase comes home, and leaves a question.
  const ending = [{ step: 16, steps: 7, at: 0 }, ...DOTS]
  const heard = phrase === 3 ? [...tones.filter(({ step }) => step < STEPS), ...ending] : tones
  return heard
    .filter(({ step }) => step >= STEPS === second)
    .map((tone) => ({ ...tone, step: tone.step % STEPS }))
}

const hits = (pattern: string) =>
  Array.from(pattern).flatMap((sign, step) => (sign === '.' ? [] : [{ sign, step }]))

/** All notes of a bar. */
export function compose(scene: Scene, bar: number, seed: number): Note[] {
  const { page, games, agents, turbo, calm } = scene
  const style = styles[page]
  const key = keyOf(scene.generation)
  const notes: Note[] = []
  const add = (voice: Voice, step: number, steps: number, at: number, loud: number) =>
    notes.push({ voice, step, steps, pitch: key + white(at), loud })

  // Twice the verse, the chorus, and then the band alone.
  const part = Math.floor(bar / PART) % 4
  const chorus = part === 2
  const alone = part === 3 || calm
  const chord = style.chords[chorus ? 1 : 0][bar % 4]!
  const random = stream(seed, page, 'bar', bar)
  const last = bar % PART === PART - 1
  // The band stays below the tune.
  const root = style.home + chord - (style.home + chord > 3 ? 7 : 0)

  // The tune, one octave up from home
  const tones = alone && !(calm && last) ? [] : sing(scene, seed, bar, chorus)
  for (const { step, steps, at } of tones) {
    // The three notes of the question stay equal.
    const strong = step % 8 === 0 || steps >= 4 || last
    const fitted = strong ? fit(at, chord) : at
    const place = style.home + 7 + fitted
    const loud = (step % 8 === 0 ? 0.8 : 0.62) * (calm ? 0.6 : 1)
    add('lead', step, steps, place, loud)
    if (games >= 2) add('echo', step + 3, Math.min(steps, 3), place, loud * 0.32)
    if (games >= 5 && steps >= 3) {
      add('harmony', step, steps, style.home + 7 + fit(fitted - 3, chord), loud * 0.45)
    }
  }
  if (games >= 7 && bar % 2 === 1 && !alone && !last) {
    const from = fit(pick([7, 9], random), chord)
    for (const [index, step] of [12, 13, 14].entries()) {
      add('answer', step, 1, style.home + 7 + fit(from + index * 2, chord), 0.26)
    }
  }

  // Every agent plays along.
  const played = spread(turbo ? STEPS : crowd(agents))
  const up = pick([1, 3], random)
  for (const [index, step] of played.entries()) {
    const at = [0, 2, 4, 7][(index * up) % 4]!
    add('pattern', step, 1, root + at, step % 4 === 0 ? 0.5 : 0.36)
  }
  if (games >= 6) {
    for (const step of [6, 14]) {
      for (const at of [0, 2, 4]) add('chord', step, 1, root + at, 0.2)
    }
  }

  // The bass holds long notes until there are drums.
  const drums = games >= 4 && !calm
  const low = root - 7
  if (drums) {
    for (const { sign, step } of hits(style.bass)) {
      add('bass', step, 2, low + { r: 0, 5: 4, 8: 7 }[sign]!, step === 0 ? 0.85 : 0.68)
    }
  } else {
    add('bass', 0, 10, low, 0.7)
    if (random() < 0.6) add('bass', 12, 3, low + 4, 0.5)
  }

  const beat = (voice: Voice, step: number, loud: number) =>
    notes.push({ voice, step, steps: 1, pitch: 0, loud })
  if (drums) {
    for (const { step } of hits(turbo ? 'x...x...x...x...' : style.kick)) beat('kick', step, 0.8)
    if (part !== 3) for (const { step } of hits(style.snare)) beat('snare', step, 0.55)
    if (games >= 6 && last) for (const step of [13, 14, 15]) beat('snare', step, 0.2 + step / 60)
  }
  if (games >= 3 && !calm) {
    const every = turbo ? 1 : drums ? 2 : 4
    for (let step = every === 4 ? 2 : 0; step < STEPS; step += every) {
      beat('hat', step, step % 4 === 2 ? 0.34 : 0.18)
    }
  }
  return notes
}
