import { openSides, way, type Miniatures, type Pen } from '../../ui/miniature'
import { around, crossOut, dots, fitting, labelOf, tile } from '../miniatures'
import { itsHost } from '../hosted/chosen'
import { tileColours } from '../hosted/tiles'

/** The sign of the host, in the middle of a square. */
function sign(pen: Pen, colour: string) {
  const small = new DOMMatrix().translate(2.2, 2.2).scale(5.6 / 24)
  const shape = new Path2D()
  shape.addPath(new Path2D(itsHost().sign), small)
  pen.fill(shape, colour)
}

export const miniatures: Miniatures = {
  edge: 1 / 20,
  board(pen, game, columns, rows) {
    const round = (6 * 10) / pen.pixels
    pen.box(around(pen, columns, rows, 3.5), 'var(--stroke)', round)
    const bed = around(pen, columns, rows, 1.5)
    pen.box(bed, 'var(--bed)', round * 0.7)
    if (game === 'nonogram') pen.box(around(pen, columns, rows), 'var(--surface)')
    if (game === 'snake') dots(pen, around(pen, columns, rows), 'var(--dot)', 10, 0.8)
    if (game !== 'sudoku' && game !== 'merge') return
    const gap = 5 / pen.pixels
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const [x, y] = [column * 10 + gap, row * 10 + gap]
        pen.box({ x, y, width: 10 - 2 * gap, height: 10 - 2 * gap }, 'var(--hole)', 1.8)
      }
    }
  },
  mines(pen, cell) {
    switch (cell.kind) {
      case 'covered':
        return tile(pen, 'var(--key)', 2.1)
      case 'flag':
      case 'wrongFlag':
        tile(pen, 'var(--host)', 2.1)
        if (pen.fine) sign(pen, 'white')
        else pen.dot(5, 5, 2.2, 'white')
        if (cell.kind === 'wrongFlag') crossOut(pen, 'var(--stroke)')
        return
      case 'open': {
        tile(pen, 'var(--surface)', 2.1)
        if (cell.near === 0) return
        const colour = `var(--near-${cell.near})`
        return pen.fine
          ? pen.words(cell.near, 5.6, colour, { font: 'body', weight: 800 })
          : pen.dot(5, 5, 2.2, colour)
      }
      default: {
        const lost = cell.kind === 'exploded'
        tile(pen, lost ? '#ce2846' : 'var(--surface)', 2.1)
        pen.dot(5, 5, 3, lost ? 'white' : 'var(--text)')
      }
    }
  },
  merge(pen, power) {
    // One that is wild has six colours, too many for a picture this small.
    const { paint, ink } = tileColours(power ?? 11)
    if (pen.fine) pen.square(0.45, 'var(--stroke)', 1.6)
    pen.square(pen.fine ? 0.45 + 3 / pen.pixels : 0.45, paint, 1.4)
    const label = labelOf(power)
    pen.words(label, fitting(label, 5, 12), ink)
  },
  sudoku(pen, digit, given) {
    pen.words(digit, 6.4, given ? 'var(--text)' : 'var(--host-ink)')
  },
  nonogram(pen, ink) {
    if (ink) pen.square(0, 'var(--host)', 0)
  },
  pipes(pen, ends, wet) {
    const path = way(ends)
    pen.line(path, 'var(--stroke)', 4, { cap: 'round' })
    pen.line(path, wet ? 'var(--host-soft)' : 'var(--surface)', 2.7, { cap: 'round' })
    if (openSides(ends).length !== 1) return
    pen.dot(5, 5, 3.3, 'var(--stroke)')
    pen.dot(5, 5, 2.6, wet ? 'var(--second)' : 'var(--surface)')
  },
  snake(pen, { ends, head, food }) {
    if (food) {
      pen.dot(5, 5, 3.9, 'var(--stroke)')
      return pen.dot(5, 5, 3, '#f0506a')
    }
    pen.line(way(ends), 'var(--stroke)', 9, { cap: 'round' })
    pen.line(way(ends), 'var(--host-soft)', 7, { cap: 'round' })
    if (!head) return
    pen.dot(5, 5, 4.6, 'var(--stroke)')
    pen.dot(5, 5, 3.8, 'var(--host-soft)')
    if (!pen.fine) return
    pen.dot(3.5, 4.6, 1, 'white')
    pen.dot(6.5, 4.6, 1, 'white')
  },
  arrows: {
    line: 'var(--arrows-accent)',
    inside: 'color-mix(in srgb, var(--arrows-accent) 45%, var(--surface))',
  },
  tower: {
    peg: (pen, x) =>
      pen.box({ x: x - 1.6, y: 12, width: 3.2, height: 82 }, 'var(--host-soft)', 1.6),
    floor(pen) {
      pen.box({ x: 0, y: 92, width: 100, height: 7 }, 'var(--stroke)', 3)
      pen.box({ x: 1, y: 93, width: 98, height: 5 }, 'var(--host)', 2)
    },
    disk(pen, box, disk) {
      const round = box.height / 2
      pen.box(box, 'var(--stroke)', round)
      const thin = Math.min(0.9, box.height * 0.16)
      const inner = {
        x: box.x + thin,
        y: box.y + thin,
        width: box.width - 2 * thin,
        height: box.height - 2 * thin,
      }
      pen.box(inner, disk % 2 ? 'var(--host)' : 'var(--second)', round - thin)
    },
  },
}
