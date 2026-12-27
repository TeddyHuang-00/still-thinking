/**
 * All sound effects, written as short tunes for the chip. They use the notes that the
 * music leaves room for, so nothing clashes with it.
 */
import type { Blip, Wave } from './chip'
import { five, fitted } from './scale'

/** Some notes, `apart` seconds from each other. */
const run = (wave: Wave, pitches: number[], apart: number, loud: number, lasts = apart): Blip[] =>
  pitches.map((pitch, index) => ({ wave, at: index * apart, lasts, pitch, loud }))

const later = (seconds: number, blips: Blip[]): Blip[] =>
  blips.map((blip) => ({ ...blip, at: blip.at + seconds }))

const up = (from: number, notes: number, by = 1) =>
  Array.from({ length: notes }, (_, index) => five(from + index * by))

const down = (from: number, notes: number, by = 1) =>
  up(from - (notes - 1) * by, notes, by).reverse()

const thud = (loud: number): Blip => ({
  wave: 'triangle',
  at: 0,
  lasts: 0.09,
  pitch: 52,
  to: 36,
  loud,
  holds: 0.3,
})

const noise = (pitch: number, lasts: number, loud: number, to?: number): Blip => ({
  wave: 'noise',
  at: 0,
  lasts,
  pitch,
  to,
  loud,
  holds: 0.25,
})

/** A `size` is whatever makes one of these larger or higher than another. */
const all = {
  // Buttons and pages
  tick: () => [{ ...noise(112, 0.012, 0.35) }],
  no: () => run('square', [48, 48], 0.07, 0.6, 0.045),
  page: (size) => run('thin', [five(3 + size)], 0.05, 0.4),
  open: () => run('thin', up(4, 2, 2), 0.045, 0.35),
  shut: () => run('thin', down(6, 2, 2), 0.045, 0.3),
  hello: () => [
    ...run('quarter', [five(7), five(7), five(7)], 0.16, 0.5, 0.07),
    { wave: 'quarter', at: 0.5, lasts: 0.4, pitch: five(10), loud: 0.6, trembles: true },
  ],

  // The shop
  buy: () => [
    { wave: 'quarter', at: 0, lasts: 0.055, pitch: five(8), loud: 0.5 },
    { wave: 'quarter', at: 0.055, lasts: 0.2, pitch: five(10), loud: 0.55, holds: 0.35 },
  ],
  tool: () => [
    ...run('quarter', [five(5), five(7), five(8), five(10)], 0.06, 0.5),
    { wave: 'thin', at: 0.24, lasts: 0.28, pitch: five(12), loud: 0.5, holds: 0.4 },
    { wave: 'triangle', at: 0.24, lasts: 0.28, pitch: five(0), loud: 0.6 },
  ],
  learn: () => [
    ...run('triangle', [five(8), five(11), five(13)], 0.11, 0.3, 0.3),
    ...later(0.05, run('thin', [five(8), five(11), five(13)], 0.11, 0.16, 0.2)),
  ],
  plug: () => [thud(0.6), ...later(0.04, run('square', [five(0), five(5)], 0.05, 0.4))],
  unplug: () => run('square', [five(5), five(0)], 0.05, 0.35),
  turbo: () => [
    { wave: 'thin', at: 0, lasts: 0.38, pitch: five(0), to: five(14), loud: 0.5 },
    { wave: 'square', at: 0, lasts: 0.38, pitch: five(-5), to: five(9), loud: 0.35 },
    noise(88, 0.4, 0.4, 118),
    ...later(0.38, run('quarter', [five(12), five(14), five(12), five(14)], 0.045, 0.45)),
  ],

  // Great moments
  sticker: () => [
    ...run('quarter', [five(7), five(9), five(10), five(12)], 0.075, 0.5),
    { wave: 'quarter', at: 0.3, lasts: 0.4, pitch: five(14), loud: 0.55, trembles: true },
    { wave: 'thin', at: 0.3, lasts: 0.4, pitch: five(12), loud: 0.35 },
    ...later(0.36, run('thin', up(15, 5), 0.05, 0.16)),
  ],
  arrival: () => [
    ...run('square', [five(0), five(2), five(3), five(5)], 0.1, 0.45),
    ...later(0.4, run('square', [five(3), five(5), five(7)], 0.1, 0.5)),
    { wave: 'square', at: 0.7, lasts: 0.6, pitch: five(8), loud: 0.55, trembles: true },
    { wave: 'quarter', at: 0.7, lasts: 0.6, pitch: five(5), loud: 0.35 },
    { wave: 'triangle', at: 0.7, lasts: 0.6, pitch: five(-5), loud: 0.8 },
  ],
  // Switched off, and on again
  retrain: () => [
    { wave: 'square', at: 0, lasts: 0.55, pitch: five(8), to: 28, loud: 0.45 },
    noise(100, 0.55, 0.25, 60),
    ...later(0.85, run('quarter', [five(5), five(5), five(5)], 0.15, 0.4, 0.06)),
    ...later(1.35, run('quarter', [five(5), five(7), five(8), five(10)], 0.08, 0.5)),
    { wave: 'triangle', at: 1.67, lasts: 0.5, pitch: five(0), loud: 0.8 },
    { wave: 'quarter', at: 1.67, lasts: 0.5, pitch: five(12), loud: 0.5, trembles: true },
  ],
  handover: () => [
    ...run('triangle', [five(10), five(8), five(7), five(5)], 0.28, 0.4, 0.34),
    { wave: 'triangle', at: 1.12, lasts: 0.9, pitch: five(3), loud: 0.45 },
    ...later(2.1, run('thin', [five(7), five(7), five(7)], 0.2, 0.4, 0.07)),
    { wave: 'thin', at: 2.75, lasts: 0.8, pitch: five(11), loud: 0.5, trembles: true },
  ],
  memory: () => {
    const box = [five(12), five(10), five(13), five(12), five(9), five(10)]
    return [
      ...run('triangle', box, 0.2, 0.32, 0.38),
      ...run(
        'thin',
        box.map((pitch) => pitch + 12),
        0.2,
        0.07,
        0.12,
      ),
    ]
  },

  // Boards
  deal: () => run('thin', up(2, 3), 0.03, 0.28),
  win: (size) => {
    const from = Math.min(size, 5)
    return [
      ...run('quarter', [five(5 + from), five(7 + from), five(8 + from)], 0.075, 0.5),
      { wave: 'quarter', at: 0.225, lasts: 0.32, pitch: five(10 + from), loud: 0.58 },
      { wave: 'thin', at: 0.225, lasts: 0.32, pitch: five(8 + from), loud: 0.36 },
      { wave: 'triangle', at: 0.225, lasts: 0.32, pitch: five(from), loud: 0.7 },
    ]
  },
  lose: () => [
    ...run('square', [five(4), five(2), five(1)], 0.12, 0.6),
    { wave: 'square', at: 0.36, lasts: 0.35, pitch: five(-1), to: five(-3), loud: 0.6 },
  ],
  undo: () => run('thin', down(8, 3), 0.035, 0.32),
  wrong: () => [
    { wave: 'square', at: 0, lasts: 0.16, pitch: 57, loud: 0.6 },
    { wave: 'square', at: 0, lasts: 0.16, pitch: 58, loud: 0.6 },
  ],

  // Minesweeper
  dig: (size) => [
    { ...noise(96, 0.03, 0.3) },
    ...run('quarter', up(4, Math.min(8, 1 + Math.floor(Math.log2(size)))), 0.032, 0.42, 0.045),
  ],
  flag: () => run('thin', [five(7), five(9)], 0.035, 0.42),
  unflag: () => run('thin', [five(9), five(7)], 0.035, 0.32),
  boom: () => [
    noise(96, 0.6, 1.3, 58),
    { wave: 'triangle', at: 0, lasts: 0.4, pitch: 50, to: 26, loud: 1 },
    { wave: 'square', at: 0, lasts: 0.12, pitch: 62, to: 38, loud: 0.8 },
  ],
  fizz: () => [noise(118, 0.3, 0.4, 100), ...run('thin', down(9, 4), 0.05, 0.3)],
  blast: () => [
    noise(100, 0.3, 0.8, 70),
    { wave: 'triangle', at: 0, lasts: 0.25, pitch: 48, to: 30, loud: 0.9 },
    ...later(0.1, run('quarter', up(5, 6), 0.04, 0.4)),
  ],
  bank: (size) => run('quarter', up(5, Math.min(9, 3 + size)), 0.05, 0.46, 0.07),

  // 2048
  slide: () => [noise(86, 0.05, 0.3, 98)],
  merge: (size) => [
    { wave: 'square', at: 0, lasts: 0.05, pitch: five(size - 2), loud: 0.5 },
    { wave: 'square', at: 0.05, lasts: 0.1, pitch: five(size), loud: 0.62, holds: 0.4 },
    ...(size >= 6 ? [{ ...thud(0.5 + size / 30) }] : []),
  ],
  record: (size) => run('quarter', up(size - 1, 4, 2), 0.06, 0.48),
  stuck: () => [
    { wave: 'square', at: 0, lasts: 0.5, pitch: five(4), to: five(-3), loud: 0.55 },
    { wave: 'thin', at: 0, lasts: 0.5, pitch: five(2), to: five(-5), loud: 0.42 },
  ],
  smash: () => [noise(104, 0.12, 0.7, 80), thud(0.8)],

  // Hanoi, where small disks are high
  lift: (size) => run('triangle', [five(10 - size)], 0.05, 0.32),
  drop: (size) => [
    { wave: 'triangle', at: 0, lasts: 0.13, pitch: five(9 - size), loud: 0.46, holds: 0.4 },
    { wave: 'thin', at: 0, lasts: 0.04, pitch: five(9 - size), loud: 0.24 },
    noise(84, 0.025, 0.4),
  ],

  // Snake
  steer: () => [noise(108, 0.014, 0.42)],
  bite: (size) => [
    { wave: 'square', at: 0, lasts: 0.035, pitch: five(3 + (size % 5)), loud: 0.42 },
    { wave: 'square', at: 0.04, lasts: 0.07, pitch: five(6 + (size % 5)), loud: 0.48, holds: 0.3 },
  ],
  feast: () => run('quarter', up(8, 6), 0.035, 0.44),
  crash: () => [
    noise(94, 0.25, 0.7, 72),
    { wave: 'square', at: 0, lasts: 0.4, pitch: five(4), to: 33, loud: 0.6 },
  ],
  shed: () => [noise(110, 0.12, 0.35), ...run('thin', down(8, 5), 0.045, 0.36)],
  brake: () => [{ wave: 'square', at: 0, lasts: 0.12, pitch: 60, to: 52, loud: 0.7 }],

  // Sudoku
  write: (size) => [
    { wave: 'quarter', at: 0, lasts: 0.09, pitch: five(2 + size), loud: 0.6, holds: 0.35 },
    noise(104, 0.012, 0.26),
  ],
  fill: (size) => run('quarter', up(4, Math.min(7, size)), 0.04, 0.42),
  scribble: () => [noise(106, 0.022, 0.42)],

  // Pipes
  twist: () => [noise(94, 0.018, 0.42), { ...run('triangle', [five(-2)], 0.04, 0.55)[0]! }],
  flow: (size) =>
    Array.from({ length: Math.min(6, size) }, (_, index) => ({
      wave: 'triangle' as const,
      at: 0.03 + index * 0.045,
      lasts: 0.045,
      pitch: five(4 + index),
      to: five(6 + index),
      loud: 0.28,
    })),
  dry: () => [{ wave: 'triangle', at: 0.02, lasts: 0.07, pitch: five(5), to: five(2), loud: 0.26 }],

  // Nonogram
  paint: (size) => [
    { wave: 'quarter', at: 0, lasts: 0.05, pitch: five(4 + (size % 6)), loud: 0.55, holds: 0.4 },
    noise(90, 0.03, 0.22),
  ],
  cross: () => run('thin', [five(3)], 0.025, 0.28),
  line: (size) => run('thin', up(7, Math.min(6, 2 + size)), 0.045, 0.36),

  // Arrows, where every link of a chain is a step higher
  launch: (size) => [
    noise(100, 0.05, 0.24, 118),
    {
      wave: 'quarter',
      at: 0,
      lasts: 0.09,
      pitch: five(2 + Math.min(12, size)),
      to: five(4 + Math.min(12, size)),
      loud: 0.46,
    },
  ],
  bump: () => [{ wave: 'triangle', at: 0, lasts: 0.09, pitch: 50, to: 43, loud: 0.6 }],
  snap: () => [
    { wave: 'triangle', at: 0, lasts: 0.09, pitch: 50, to: 43, loud: 0.6 },
    ...run('thin', down(4, 3), 0.06, 0.3),
  ],

  // Hooks that set each other off
  signal: (size) => run('thin', up(9, Math.min(5, size + 1)), 0.05, 0.2),
} satisfies Record<string, (size: number) => Blip[]>

export type Effect = keyof typeof all

export const effects: Record<Effect, (size: number) => Blip[]> = all

/** Moves a sound to another key, and into the chord that is heard now. Noise has neither. */
export const inKey = (blips: Blip[], key: number, chord: readonly number[] = []): Blip[] =>
  blips.map((blip) =>
    blip.wave === 'noise'
      ? blip
      : {
          ...blip,
          pitch: fitted(blip.pitch + key, chord),
          ...(blip.to !== undefined && { to: blip.to + key }),
        },
  )
