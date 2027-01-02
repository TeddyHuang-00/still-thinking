import { way, type Miniatures } from '../../ui/miniature'
import { around, crossOut, dots, fitting, flag, hatch, labelOf, lines } from '../miniatures'

const paper = 'var(--surface)'
const ink = 'var(--text)'

/** Printed in two inks, with dots and hatching for everything in between. */
export const miniatures: Miniatures = {
  edge: 1 / 60,
  board(pen, game, columns, rows) {
    pen.box(around(pen, columns, rows, 2), ink)
    pen.box(around(pen, columns, rows), game === 'merge' ? 'var(--line)' : paper)
    if (['mines', 'sudoku', 'nonogram', 'pipes'].includes(game)) {
      lines(pen, columns, rows, 'var(--line)')
    }
    if (game === 'sudoku') {
      const box = columns === 6 ? [3, 2] : [Math.sqrt(columns), Math.sqrt(columns)]
      const thin = 10 / pen.pixels
      for (let at = box[0]!; at < columns; at += box[0]!) {
        pen.box({ x: at * 10 - thin, y: 0, width: thin, height: rows * 10 }, ink)
      }
      for (let at = box[1]!; at < rows; at += box[1]!) {
        pen.box({ x: 0, y: at * 10 - thin, width: columns * 10, height: thin }, ink)
      }
    }
  },
  mines(pen, cell) {
    const accent = 'var(--mines-accent)'
    switch (cell.kind) {
      case 'covered': {
        if (!pen.fine) return pen.square(0, `color-mix(in srgb, ${accent} 42%, ${paper})`)
        // Keep the printer's four-pixel pattern when there is room for it.
        const gap = pen.whole(0.4, 1)
        const step = 40 / pen.pixels
        const side = 10 - gap * 2
        pen.square(gap, `color-mix(in srgb, ${accent} 9%, ${paper})`)
        return dots(
          pen,
          { x: gap, y: gap, width: side, height: side },
          accent,
          step,
          step / 4,
          0.75,
        )
      }
      case 'flag':
      case 'wrongFlag': {
        const wrong = cell.kind === 'wrongFlag'
        const colour = wrong ? accent : 'var(--mines-on-accent)'
        pen.square(0, wrong ? paper : accent)
        if (pen.fine) {
          pen.line(flag.pole, colour, 1, { cap: 'round' })
          pen.fill(flag.pennant, colour)
        }
        if (wrong) crossOut(pen, 'var(--danger)')
        return
      }
      case 'open':
        if (cell.near === 0) return
        if (!pen.fine) return pen.square(0, ink, 0, 0.06 + cell.near * 0.1)
        return pen.words(cell.near, 5.8, ink, { weight: Math.min(900, 350 + cell.near * 150) })
      default:
        if (cell.kind === 'exploded') pen.square(0, 'var(--danger)')
        return pen.line(
          'M5 1.6V8.4M2 3.3L8 6.7M8 3.3L2 6.7',
          cell.kind === 'exploded' ? paper : ink,
          1.7,
          { cap: 'round' },
        )
    }
  },
  merge(pen, power) {
    const strength = Math.min(((power ?? 1) - 1) / 9, 1)
    const label = labelOf(power)
    const size = fitting(label, 5.4, 14)
    if (!power || strength >= 0.5) {
      pen.square(0.3, power ? 'var(--merge-accent)' : ink, 0.6)
      return pen.words(label, size, power ? 'var(--merge-on-accent)' : paper, { weight: 900 })
    }
    pen.square(0.3, 'var(--merge-accent)', 0.6)
    pen.square(0.7, paper, 0.3)
    dots(pen, { x: 1, y: 1, width: 8, height: 8 }, 'var(--merge-accent)', 1.6, 0.3 + strength, 0.8)
    const wide = 1.6 + label.length * size * 0.62
    pen.box({ x: 5 - wide / 2, y: 2.4, width: wide, height: 5.2 }, paper)
    pen.words(label, size, ink, { weight: 900 })
  },
  sudoku(pen, digit, given) {
    const paint = given ? ink : 'var(--sudoku-accent)'
    pen.words(digit, 7.6, paint, { weight: given ? 850 : 600 })
  },
  nonogram(pen, filled) {
    if (filled) pen.square(0, ink)
  },
  pipes(pen, ends, wet) {
    const tap = [1, 2, 4, 8].includes(ends)
    pen.line(way(ends), ink, 4.6)
    if (tap) pen.dot(5, 5, 3, ink)
    const inside = wet ? 'var(--pipes-accent)' : paper
    pen.line(way(ends), inside, wet ? 3 : 2)
    if (tap) pen.dot(5, 5, 1.6, inside)
  },
  snake(pen, { ends, head, food }) {
    const accent = 'var(--snake-accent)'
    if (food) {
      pen.dot(5, 5.6, 3.2, ink)
      return pen.line('M5 3.4Q5.4 1.6 7.2 1.4', ink, 1.4, { cap: 'round' })
    }
    pen.line(way(ends), accent, 7.4, { cap: head ? 'butt' : 'round' })
    pen.dot(5, 5, head ? 4.6 : 0.9, head ? accent : 'var(--snake-on-accent)')
    if (head) pen.dot(5, 5, 1.7, 'var(--snake-on-accent)')
  },
  arrows: { line: 'color-mix(in srgb, var(--text) 78%, var(--surface))' },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 0.7, y: 10, width: 1.4, height: 83 }, 'var(--line)'),
    floor: (pen) => pen.box({ x: 0, y: 93, width: 100, height: 2.4 }, ink),
    disk(pen, box, disk) {
      const accent = 'var(--tower-accent)'
      pen.box(box, accent, 0.8)
      if (disk % 2 || box.height < 3.5) {
        if (disk % 2 === 0) pen.box(box, paper, 0.8, 0.45)
        return
      }
      const thin = 0.9
      const inside = {
        x: box.x + thin,
        y: box.y + thin,
        width: box.width - 2 * thin,
        height: box.height - 2 * thin,
      }
      pen.box(inside, paper)
      hatch(pen, inside, accent, 3.4, 1)
    },
  },
}
