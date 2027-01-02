import { way, type Box, type Miniatures, type Pen } from '../../ui/miniature'
import { around, dither, fitting, labelOf, tile } from '../miniatures'

/** A point of light is as large as this many pixels. */
const point = (pen: Pen) => (10 * Math.max(1, Math.round(pen.pixels / 11))) / pen.pixels
const letters = { weight: 400, font: 'body' } as const

/** All of it could be made of characters, in one colour and without any curves. */
export const miniatures: Miniatures = {
  edge: 1 / 50,
  board(pen, _, columns, rows) {
    pen.box(around(pen, columns, rows, 2), 'var(--line)')
    pen.box(around(pen, columns, rows), 'var(--surface)')
  },
  mines(pen, cell) {
    const accent = 'var(--mines-accent)'
    switch (cell.kind) {
      case 'covered': {
        const gap = pen.fine ? 10 / pen.pixels : 0
        const side = 10 - 2 * gap
        const colour = 'color-mix(in srgb, var(--text) 62%, var(--surface))'
        return dither(
          pen,
          { x: gap, y: gap, width: side, height: side },
          colour,
          Math.min(point(pen), 20 / pen.pixels),
        )
      }
      case 'wrongFlag':
        return pen.words('X', 7.2, 'var(--danger)', letters)
      case 'flag':
        pen.square(0, accent)
        if (pen.fine) pen.words('F', 7.2, 'var(--mines-on-accent)', letters)
        return
      case 'open':
        if (cell.near === 0) return
        if (pen.fine) return pen.words(cell.near, 7.2, accent, letters)
        return pen.box({ x: 3, y: 3, width: 4, height: 4 }, accent, 0, 0.35 + cell.near * 0.12)
      default:
        if (cell.kind === 'exploded') pen.square(0, 'var(--danger)')
        return pen.words(
          '*',
          11,
          cell.kind === 'exploded' ? 'var(--surface)' : 'var(--danger)',
          letters,
        )
    }
  },
  merge(pen, power) {
    const accent = 'var(--merge-accent)'
    const shade = power ? Math.min(4, Math.floor((power - 1) / 2)) : 4
    const label = power ? labelOf(power) : '*'
    const thin = pen.whole(0.5, 1)
    const inside: Box = { x: 2 * thin, y: 2 * thin, width: 10 - 4 * thin, height: 10 - 4 * thin }
    pen.box(
      { x: thin, y: thin, width: 10 - 2 * thin, height: 10 - 2 * thin },
      power ? accent : 'var(--danger)',
    )
    if (shade < 4) {
      pen.box(inside, 'var(--surface)')
      if (shade > 0)
        dither(
          pen,
          inside,
          'color-mix(in srgb, var(--text) 70%, var(--surface))',
          point(pen),
          shade / 4,
        )
    }
    const size = fitting(label, 6.4, 18)
    if (shade > 0 && shade < 4) {
      const wide = label.length * size * 0.42 + 1.2
      pen.box({ x: 5 - wide / 2, y: 2.6, width: wide, height: 4.8 }, 'var(--surface)')
    }
    pen.words(label, size, shade === 4 ? 'var(--merge-on-accent)' : accent, letters)
  },
  sudoku(pen, digit, given) {
    pen.words(digit, 10, given ? 'var(--text)' : 'var(--sudoku-accent)', letters)
    if (!given) pen.box({ x: 3, y: 8.8, width: 4, height: 10 / pen.pixels }, 'var(--sudoku-accent)')
  },
  nonogram(pen, ink) {
    if (ink) tile(pen, 'var(--nonogram-accent)')
  },
  pipes(pen, ends, wet) {
    const lit = 'var(--pipes-accent)'
    const paint = wet ? lit : 'color-mix(in srgb, var(--text) 55%, var(--surface))'
    const square = { cap: 'butt', join: 'miter' } as const
    const wide = pen.whole(3.4, 3)
    pen.line(way(ends), paint, wide, square)
    const tap = [1, 2, 4, 8].includes(ends)
    if (tap) pen.square(2.2, paint)
    if (wet) return
    pen.line(way(ends), 'var(--surface)', wide - pen.whole(1.8, 2), square)
    if (tap) pen.square(3.4, 'var(--surface)')
  },
  snake(pen, { ends, head, food }) {
    if (food) return pen.fill('M4 2H6V4H8V6H6V8H4V6H2V4H4Z', 'var(--danger)')
    pen.line(way(ends), 'var(--text)', pen.whole(7), { cap: 'butt', join: 'miter' })
    pen.square(1.5, 'var(--text)')
    if (!head) return
    pen.square(0.5, 'var(--danger)')
    pen.square(3.4, 'var(--background)')
  },
  arrows: { line: 'var(--arrows-accent)' },
  tower: {
    peg: (pen, x) =>
      pen.box(
        { x: x - pen.whole(0.8), y: 10, width: pen.whole(1.6, 1), height: 83 },
        'var(--line)',
      ),
    floor: (pen) =>
      pen.box({ x: 0, y: pen.whole(93), width: 100, height: pen.whole(2.4, 1) }, 'var(--text)'),
    disk(pen, box, disk) {
      if (disk % 2) pen.box(box, 'var(--tower-accent)')
      else dither(pen, box, 'var(--tower-accent)', pen.whole(1, 1))
    },
  },
}
