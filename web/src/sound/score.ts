/**
 * The tunes, written down by hand. One idea runs through all of them: three equal notes,
 * and then a leap. `music.ts` arranges them for as many voices as the game has brought.
 *
 * Everything is written in C, and moved to the key of the generation later. A bar has
 * eight eighths, each a note such as `g4`. A `.` holds the last note and `-` is silence,
 * and a comma puts two sixteenths into one eighth.
 */
import type { PageId } from '../engine/games'
import type { Wave } from './chip'

export type Page = PageId

export const STEPS = 16
/** Bars in a verse or a chorus. */
export const PART = 8

export interface Tone {
  /** Sixteenths from the start of its bar. */
  step: number
  /** It may last into the next bar. */
  steps: number
  /** A MIDI note. */
  pitch: number
}

export interface Chord {
  /** The name of its root, from 0 for C. */
  root: number
  /** Halftones above the root: third, fifth, and perhaps a seventh. */
  above: number[]
  /** Sixteenths from the start of the bar. */
  step: number
}

export interface Section {
  bars: { tones: Tone[]; chords: Chord[] }[]
  wave: Wave
}

export interface Piece {
  /** Quarter notes in a minute. */
  tempo: number
  verse: Section
  chorus: Section
  /**
   * What the bass plays once there are drums, in one or two bars of sixteenths: the root,
   * the fifth, the octave, or a step towards the next root.
   */
  bass: string
  kick: string
  snare: string
  /** When the chords sound, and whether they last until the next one. */
  chords: string
  long?: boolean
  /** In which order the notes of a chord come behind the tune. */
  figure: number[]
  /** Whether the verse jumps about too much for a second voice. */
  solo?: boolean
}

const NAMES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
const SHIFTS: Record<string, number> = { '#': 1, b: -1, '': 0 }

function pitchOf(note: string): number {
  const [, name, shift, octave] = /^([a-g])([#b]?)(\d)$/.exec(note)!
  return 12 * (Number(octave) + 1) + NAMES[name!]! + SHIFTS[shift!]!
}

function tonesOf(tune: string): Tone[][] {
  let last: Tone | undefined
  return tune.split('|').map((bar) => {
    const tones: Tone[] = []
    let step = 0
    for (const eighth of bar.trim().split(/\s+/)) {
      const parts = eighth.split(',')
      for (const part of parts) {
        const steps = 2 / parts.length
        if (part === '-') last = undefined
        else if (part === '.') last!.steps += steps
        else tones.push((last = { step, steps, pitch: pitchOf(part) }))
        step += steps
      }
    }
    return tones
  })
}

const KINDS: Record<string, number[]> = {
  '': [4, 7],
  m: [3, 7],
  7: [4, 7, 10],
  m7: [3, 7, 10],
  maj7: [4, 7, 11],
  dim: [3, 6],
}

const chordsOf = (chords: string): Chord[][] =>
  chords.split('|').map((bar) => {
    const names = bar.trim().split(/\s+/)
    return names.map((name, at) => {
      const [, letter, shift, kind] = /^([A-G])([#b]?)(.*)$/.exec(name)!
      return {
        root: (NAMES[letter!.toLowerCase()]! + SHIFTS[shift!]! + 12) % 12,
        above: KINDS[kind!]!,
        step: (at * STEPS) / names.length,
      }
    })
  })

function section(wave: Wave, chords: string, tune: string): Section {
  const harmony = chordsOf(chords)
  return { wave, bars: tonesOf(tune).map((tones, bar) => ({ tones, chords: harmony[bar]! })) }
}

export const pieces: Record<Page, Piece> = {
  // Curious and light, since it is the first that anybody hears.
  mines: {
    tempo: 96,
    verse: section(
      'quarter',
      'C | Am | F | G | C | Am | Dm G | C',
      `g4 g4 g4 -  e5 .  d5 c5 | a4 .  -  c5 .  b4 a4 .  |
       a4 a4 a4 -  f5 .  e5 d5 | b4 .  -  d5 .  .  -  -  |
       g4 g4 g4 -  e5 .  d5 c5 | a4 .  -  c5 .  e5 a5 .  |
       f5 .  e5 d5 b4 .  d5 .  | c5 .  .  -  g4 g4 g4 -`,
    ),
    // The last two chords come from elsewhere, and lift the tune back home.
    chorus: section(
      'square',
      'F | G | Em | Am | F | G | Ab | Bb',
      `c5 .  a4 c5 f5 .  .  e5 | d5 .  b4 d5 g5 .  .  f5 |
       e5 .  b4 e5 g5 .  f5 e5 | c5 .  .  -  a4 b4 c5 d5 |
       f5 .  -  f5 .  e5 d5 c5 | d5 .  -  d5 .  e5 f5 d5 |
       eb5 . c5 eb5 ab5 . . g5 | f5 .  d5 f5 bb5 . .  -`,
    ),
    bass: 'r.....r.5.....>.',
    kick: 'x.....x.x.......',
    snare: '....x.......x...',
    chords: '..x...x...x...x.',
    figure: [0, 2, 1, 2],
  },

  // Two of the same become something higher and longer.
  merge: {
    tempo: 104,
    verse: section(
      'square',
      'Dm | G | Dm | G | F | G | Em7 | A',
      `d5 d5 f5 .  -  d5 .  c5 | d5 .  -  b4 .  g4 a4 b4 |
       d5 d5 f5 .  -  d5 .  f5 | g5 .  -  f5 .  d5 -  -  |
       f5 f5 a5 .  -  f5 .  e5 | g5 .  -  d5 .  b4 c5 d5 |
       e5 e5 g5 .  -  e5 .  d5 | c#5 . .  -  a4 a4 a4 -`,
    ),
    chorus: section(
      'quarter',
      'Bb | C | Am | Dm | Bb | C | A7 | A7',
      `bb4 . d5 .  f5 .  .  d5 | c5 .  e5 .  g5 .  .  e5 |
       a5 .  -  g5 .  e5 c5 .  | d5 .  .  .  -  a4 c5 d5 |
       bb5 . a5 f5 .  .  d5 .  | g5 .  e5 .  c5 .  e5 g5 |
       a5 .  .  g5 .  .  e5 .  | c#5 . e5 .  a4 a4 a4 -`,
    ),
    bass: 'r..r..8...r.r.>.',
    kick: 'x..x..x...x.....',
    snare: '....x.......x...',
    chords: '..x..x....x..x..',
    figure: [0, 1, 2, 1],
  },

  // One note stays while the others move around it, as the disks of a tower do.
  tower: {
    tempo: 108,
    verse: section(
      'thin',
      'Am | Dm | G | C | F | Bdim | E | Am',
      `e5 c5 e5 a4 e5 c5 e5 a5 | f5 d5 f5 a4 f5 d5 f5 a5 |
       d5 b4 d5 g4 d5 b4 d5 g5 | e5 c5 e5 g4 e5 .  -  -  |
       c5 a4 c5 f4 c5 a4 c5 f5 | d5 b4 d5 f4 d5 b4 d5 f5 |
       b4 g#4 b4 e4 b4 . d5 .  | c5 .  .  -  a4 a4 a4 -`,
    ),
    chorus: section(
      'square',
      'F | G | C | Am | Dm | E | Am | E',
      `a5 .  .  g5 .  .  f5 .  | g5 .  .  f5 .  .  d5 .  |
       e5 .  .  d5 .  .  c5 .  | c5 .  .  b4 .  .  a4 .  |
       f5 .  .  e5 .  .  d5 .  | e5 .  .  d5 .  .  b4 .  |
       c5 .  b4 a4 .  e5 a5 .  | g#5 . .  -  e5 e5 e5 -`,
    ),
    bass: 'r...5...r...>...',
    kick: 'x.......x.......',
    snare: '....x.......x...',
    chords: 'x.......x.......',
    long: true,
    figure: [2, 1, 0, 1],
    solo: true,
  },

  // Never leaps, and never stops for long.
  snake: {
    tempo: 128,
    verse: section(
      'square',
      'Am | Am | F | G | Am | Am | F G | Am',
      `a4 a4 a4 b4 c5 .  b4 c5 | d5 .  c5 d5 e5 .  .  -  |
       f5 .  e5 f5 .  e5 d5 c5 | d5 .  c5 d5 .  c5 b4 g4 |
       a4 a4 a4 b4 c5 .  b4 c5 | d5 .  e5 f5 g5 .  .  -  |
       a5 .  g5 f5 g5 .  f5 d5 | e5 .  .  -  a4 a4 a4 -`,
    ),
    chorus: section(
      'quarter',
      'F | C | G | Am | F | C | Dm | E',
      `a5 .  .  .  g5 f5 .  c5 | e5 .  .  .  d5 c5 .  g4 |
       b4 .  c5 d5 .  b4 d5 g5 | e5 .  .  .  -  c5 d5 e5 |
       f5 .  .  c5 f5 .  g5 a5 | g5 .  .  e5 g5 .  .  -  |
       f5 .  e5 d5 .  e5 f5 .  | e5 .  .  .  g#5 . b5 -`,
    ),
    bass: 'r.r.8.r.r.r.8.>.',
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    chords: '..x...x...x...x.',
    figure: [0, 2, 1, 2],
  },

  // A quiet evening with a book, somewhere warm.
  sudoku: {
    tempo: 88,
    verse: section(
      'quarter',
      'Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | Em7 A7 | Dm7 G7',
      `-  a4 c5 e5 .  d5 .  c5 | b4 .  .  d5 .  .  -  -  |
       -  g4 b4 d5 .  c5 .  b4 | a4 .  .  c5 .  .  -  -  |
       -  a4 c5 e5 .  f5 .  e5 | d5 .  .  b4 .  .  g4 a4 |
       b4 .  g4 .  c#5 . e5 .  | d5 .  .  -  g4 g4 g4 -`,
    ),
    chorus: section(
      'triangle',
      'Fmaj7 | Fm | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | G7',
      `a5 .  .  g5 .  .  e5 .  | ab5 . .  g5 .  .  f5 .  |
       g5 .  .  e5 .  .  c5 .  | e5 .  .  c#5 . .  a4 .  |
       f5 .  .  a5 .  .  f5 .  | e5 .  d5 b4 .  .  g4 .  |
       c5 .  .  .  .  .  -  -  | -  -  -  -  g4 g4 g4 -`,
    ),
    bass: 'r.....5.5.....>.',
    kick: 'x.....x.x.....x.',
    snare: 'x.....x.....x.......x.....x.....',
    chords: '..x..x....x..x..',
    figure: [0, 2, 3, 1],
  },

  // Runs along until it finds its way.
  pipes: {
    tempo: 112,
    verse: section(
      'quarter',
      'G | F | C | G | G | F | C D | G',
      `g4 b4 d5 g5 .  d5 b4 d5 | f4 a4 c5 f5 .  c5 a4 c5 |
       e5 .  c5 e5 g5 .  e5 c5 | d5 .  b4 .  g4 .  .  -  |
       g4 b4 d5 g5 .  a5 b5 .  | a5 .  f5 c5 .  a4 c5 f5 |
       e5 .  g5 .  f#5 . a5 .  | g5 .  .  -  d5 d5 d5 -`,
    ),
    chorus: section(
      'square',
      'Em | C | G | D | Em | C | Am | D',
      `e5 .  g5 .  b5 .  .  g5 | c5 .  e5 .  g5 .  .  e5 |
       d5 .  g5 .  b5 .  a5 g5 | a5 .  .  f#5 . .  d5 .  |
       g5 .  e5 .  b4 .  .  e5 | g5 .  e5 .  c5 .  .  e5 |
       c5 .  e5 .  a5 .  g5 e5 | f#5 . .  -  d5 d5 d5 -`,
    ),
    bass: 'r.....r.....5.>.',
    kick: 'x.....x.....x...',
    snare: '....x.......x...',
    chords: 'x.....x.....x...',
    figure: [0, 1, 2, 1],
  },

  // Blocks of notes with gaps, like a clue, until something comes into view.
  nonogram: {
    tempo: 80,
    verse: section(
      'thin',
      'Am | Fmaj7 | Dm | E | Am | Fmaj7 | Bb | E',
      `e5 e5 -  c5 .  .  b4 .  | a4 .  .  -  e5 .  .  -  |
       d5 d5 -  f5 .  .  e5 .  | b4 .  .  -  g#4 . .  -  |
       e5 e5 -  c5 .  .  b4 .  | a4 .  .  c5 .  .  f5 .  |
       f5 f5 -  d5 .  .  bb4 . | g#4 . .  -  b4 b4 b4 -`,
    ),
    chorus: section(
      'triangle',
      'C | G | Am | Em | F | C | Dm | E',
      `g5 .  .  .  e5 .  c5 .  | d5 .  .  .  b4 .  g4 .  |
       c5 .  .  .  e5 .  a5 .  | g5 .  .  .  .  .  e5 .  |
       a5 .  .  .  f5 .  c5 .  | e5 .  .  .  g5 .  .  .  |
       f5 .  .  e5 .  .  d5 .  | e5 .  .  -  b4 b4 b4 -`,
    ),
    bass: 'r.......5.....>.',
    kick: 'x.........x.....',
    snare: '........x.......',
    chords: 'x...............',
    long: true,
    figure: [0, 2, 1, 3],
  },

  // Calls that are answered from afar, always a little further on.
  arrows: {
    tempo: 104,
    verse: section(
      'quarter',
      'Dm | Dm | Bb | C | Dm | F | Gm | A',
      `d5 d5 d5 -  a5 .  .  -  | f5 f5 f5 -  c5 .  .  -  |
       d5 d5 d5 -  g5 .  .  f5 | e5 .  .  g5 .  .  -  -  |
       d5 d5 d5 -  a5 .  .  -  | c6 .  a5 .  f5 .  .  -  |
       bb4 . d5 .  g5 .  f5 .  | e5 .  c#5 . a4 a4 a4 -`,
    ),
    chorus: section(
      'square',
      'Bb | C | F | Dm | Bb | C | Dm | A',
      `f5 .  d5 .  bb4 . d5 f5 | g5 .  e5 .  c5 .  e5 g5 |
       a5 .  .  g5 f5 .  c5 .  | f5 .  .  e5 d5 .  .  -  |
       d5 .  f5 .  bb5 . .  a5 | g5 .  e5 .  g5 .  c6 .  |
       a5 .  .  f5 .  .  d5 .  | e5 .  .  -  a4 a4 a4 -`,
    ),
    bass: 'r...r...5...r.>.',
    kick: 'x.......x..x....',
    snare: '....x.......x...',
    chords: '..x...x...x...x.',
    figure: [0, 1, 3, 2],
  },

  // Three knocks, and somebody listens whether anything gives.
  password: {
    tempo: 100,
    verse: section(
      'thin',
      'Am | Am | Dm | E | Am | F | Bdim | E',
      `a4 a4 a4 -  e5 .  -  d5 | e5 .  -  c5 -  a4 -  -  |
       d5 d5 d5 -  a5 .  -  f5 | g#5 . -  e5 -  b4 -  -  |
       a4 a4 a4 -  e5 .  -  c5 | f5 .  -  c5 -  a4 -  -  |
       b4 .  d5 .  f5 .  .  d5 | e5 .  .  -  e4 e4 e4 -`,
    ),
    chorus: section(
      'square',
      'F | G | C | Am | F | G | E | E',
      `a5 .  c5 .  f5 .  .  e5 | b5 .  d5 .  g5 .  .  f5 |
       e5 .  g4 .  c5 .  e5 g5 | a5 .  .  -  e5 d5 c5 b4 |
       a4 .  c5 .  f5 .  a5 .  | g5 .  d5 .  b4 .  d5 .  |
       g#4 . b4 .  e5 .  g#5 . | b5 .  .  -  e5 e5 e5 -`,
    ),
    bass: 'r.......5.r...>.',
    kick: 'x.....x.........',
    snare: '........x.......',
    chords: '..x...x.....x...',
    figure: [0, 2, 1, 2],
  },

  // Whatever one side plays, the other turns upside down.
  reversi: {
    tempo: 112,
    verse: section(
      'quarter',
      'Em | Em | Am | B | Em | C | Am | B',
      `e5 .  g5 .  b5 .  .  -  | b4 .  g4 .  e4 .  .  -  |
       a4 .  c5 .  e5 .  .  -  | f#5 . d#5 . b4 .  .  -  |
       e5 .  g5 .  b5 .  a5 g5 | g4 .  e5 .  c5 .  d5 e5 |
       a5 .  e5 .  c5 .  .  -  | b4 .  d#5 . b4 b4 b4 -`,
    ),
    chorus: section(
      'square',
      'C | G | Am | Em | C | G | B | B',
      `e5 .  g5 .  c6 .  .  b5 | b5 .  g5 .  d5 .  .  e5 |
       c5 .  e5 .  a5 .  .  g5 | g5 .  e5 .  b4 .  .  -  |
       e5 g5 c6 .  g5 e5 c5 .  | d5 g5 b5 .  g5 d5 b4 .  |
       f#5 . d#5 . b4 .  d#5 . | f#5 . .  -  b4 b4 b4 -`,
    ),
    bass: 'r...5...r...5.>.',
    kick: 'x...x...x...x...',
    snare: '....x.......x..x',
    chords: '..x...x...x...x.',
    figure: [0, 1, 2, 3],
  },

  // Three notes, and what becomes of them.
  life: {
    tempo: 88,
    verse: section(
      'triangle',
      'G | G | Em | Em | C | C | D | D',
      `g4 .  b4 .  d5 .  .  -  | g4 .  b4 .  e5 .  .  -  |
       g4 .  b4 .  e5 .  g5 .  | e5 .  b4 .  g4 .  .  -  |
       c5 .  e5 .  g5 .  .  -  | c5 .  e5 .  a5 .  .  -  |
       d5 .  f#5 . a5 .  f#5 . | d5 .  .  -  f#4 f#4 f#4 -`,
    ),
    chorus: section(
      'quarter',
      'C | D | G | Em | C | D | G | G',
      `e5 .  g5 .  e5 .  c5 .  | f#5 . a5 .  f#5 . d5 .  |
       g5 .  b5 .  g5 .  d5 .  | e5 .  g5 .  b5 .  .  a5 |
       g5 .  e5 .  c5 .  e5 g5 | a5 .  f#5 . d5 .  f#5 a5 |
       b5 .  a5 .  g5 .  d5 .  | g5 .  .  -  g4 b4 d5 -`,
    ),
    bass: 'r.......r...5...',
    kick: 'x.......x.......',
    snare: '............x...',
    chords: '..x...x...x...x.',
    figure: [0, 2, 3, 1],
  },

  // The same idea as in the quarry, with all the time in the world.
  progress: {
    tempo: 72,
    verse: section(
      'triangle',
      'Fmaj7 | G | Em7 | Am | Dm7 | G | C | C',
      `-  g4 g4 g4 e5 .  .  .  | d5 .  .  c5 b4 .  .  .  |
       -  g4 g4 g4 d5 .  .  .  | c5 .  .  b4 a4 .  .  .  |
       -  a4 a4 a4 f5 .  .  e5 | d5 .  .  e5 .  .  f5 .  |
       e5 .  .  .  .  .  .  .  | -  -  -  -  g4 g4 g4 -`,
    ),
    chorus: section(
      'quarter',
      'F | Fm | C | Am | Dm | G | Ab | Bb',
      `a5 .  .  .  g5 .  f5 .  | ab5 . .  .  g5 .  f5 .  |
       e5 .  .  .  g5 .  .  .  | e5 .  .  d5 c5 .  .  .  |
       d5 .  .  e5 f5 .  a5 .  | g5 .  .  f5 d5 .  .  .  |
       eb5 . .  .  c5 .  eb5 . | f5 .  .  .  d5 .  .  -`,
    ),
    bass: 'r.......r...5...',
    kick: 'x...............',
    snare: '........x.......',
    chords: 'x...............',
    long: true,
    figure: [0, 1, 2, 3],
  },
}
