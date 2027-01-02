import { openSides, way, type Miniatures, type Pen } from '../../ui/miniature'
import { itsHost } from '../hosted/chosen'
import { tileColours } from '../hosted/tiles'
import { around, crossOut, dots, fitting, labelOf, tile } from '../miniatures'

/** The sign of the host, in the middle of a square. */
function sign(pen: Pen, colour: string) {
  const small = new DOMMatrix().translate(2.2, 2.2).scale(5.6 / 24)
  const shape = new Path2D()
  shape.addPath(new Path2D(itsHost().sign), small)
  pen.fill(shape, colour)
}

/** A cut stone */
const stone = 'M1.4 4.2L3 1.6H7L8.6 4.2L5 9Z'

export const miniatures: Miniatures = {
  edge: 1 / 20,
  board(pen, game, columns, rows) {
    pen.box(around(pen, columns, rows, 4), 'var(--gold)')
    pen.box(around(pen, columns, rows, 3), 'var(--surface)')
    if (game === 'mines' || game === 'nonogram') {
      return pen.box(around(pen, columns, rows), 'var(--grid)')
    }
    pen.box(around(pen, columns, rows), 'var(--bed)')
    if (game === 'snake') dots(pen, around(pen, columns, rows), 'var(--dot)', 10, 0.7)
    if (game !== 'sudoku' && game !== 'merge') return
    const gap = 5 / pen.pixels
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [x, y] = [column * 10 + gap, row * 10 + gap]
        pen.box({ x, y, width: 10 - 2 * gap, height: 10 - 2 * gap }, 'var(--hole)')
      }
    }
  },
  mines(pen, cell) {
    const host = 'var(--host)'
    switch (cell.kind) {
      case 'covered':
      case 'flag':
      case 'wrongFlag':
        if (!pen.fine) pen.square(0, host)
        else {
          tile(
            pen,
            pen.shade([
              `color-mix(in srgb, ${host} 80%, white)`,
              host,
              `color-mix(in srgb, ${host} 87%, black)`,
            ]),
          )
          pen.line('M1 1H9V9H1Z', 'var(--inlay)', 10 / pen.pixels, { join: 'miter' })
        }
        if (cell.kind === 'covered') return
        if (pen.fine) sign(pen, 'white')
        else pen.dot(5, 5, 2.2, 'white')
        if (cell.kind === 'wrongFlag') crossOut(pen, '#14102a')
        return
      case 'open': {
        tile(pen, 'var(--surface)')
        if (cell.near === 0) return
        const colour = `var(--near-${cell.near})`
        return pen.fine ? pen.words(cell.near, 6.8, colour) : pen.dot(5, 5, 2.2, colour)
      }
      default: {
        const lost = cell.kind === 'exploded'
        tile(pen, lost ? '#b3233a' : 'var(--surface)')
        pen.dot(5, 5, 3, lost ? 'white' : 'var(--text)')
      }
    }
  },
  merge(pen, power) {
    // One that is wild has six colours, too many for a picture this small.
    const { paint, ink } = tileColours(power ?? 11)
    pen.square(0.45, pen.fine ? 'var(--gold)' : paint)
    if (pen.fine) pen.square(0.45 + 2 / pen.pixels, paint)
    const label = labelOf(power)
    pen.words(label, fitting(label, 5.4, 14), ink, { font: 'body', weight: 800 })
  },
  sudoku(pen, digit, given) {
    pen.words(digit, 7, given ? 'var(--text)' : 'var(--host-ink)', { font: 'body', weight: 800 })
  },
  nonogram(pen, ink) {
    if (ink) pen.square(0, 'var(--host)')
    else pen.square(2 / pen.pixels, 'var(--surface)')
  },
  pipes(pen, ends, wet) {
    const path = way(ends)
    pen.line(path, 'var(--rim)', 3.6, { cap: 'round' })
    pen.line(path, wet ? 'var(--gold)' : 'var(--dry)', 2.3, { cap: 'round' })
    if (openSides(ends).length !== 1) return
    pen.dot(5, 5, 3.1, 'var(--rim)')
    pen.dot(5, 5, 2.4, wet ? 'var(--gold)' : 'var(--dry)')
  },
  snake(pen, { ends, head, food }) {
    if (food) return pen.fill(new Path2D(stone), '#c93b52')
    pen.line(way(ends), 'var(--gold)', 8.4, { cap: 'round' })
    pen.line(way(ends), 'var(--host)', 6.2, { cap: 'round' })
    if (!head) return
    pen.dot(5, 5, 4.6, 'var(--gold)')
    pen.dot(5, 5, 3.6, 'var(--host)')
    if (!pen.fine) return
    pen.dot(3.5, 4.6, 0.9, 'white')
    pen.dot(6.5, 4.6, 0.9, 'white')
  },
  arrows: { line: 'var(--arrows-accent)' },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 1.2, y: 12, width: 2.4, height: 82 }, 'var(--gold)'),
    floor(pen) {
      pen.box({ x: 0, y: 92, width: 100, height: 6 }, 'var(--gold)')
      pen.box({ x: 1, y: 93, width: 98, height: 4 }, 'var(--host)')
    },
    disk(pen, box, disk) {
      pen.box(box, 'var(--rim)', 1)
      const thin = Math.min(0.7, box.height * 0.12)
      const inner = {
        x: box.x + thin,
        y: box.y + thin,
        width: box.width - 2 * thin,
        height: box.height - 2 * thin,
      }
      pen.box(inner, disk % 2 ? 'var(--host)' : 'var(--gold)')
    },
  },
}
