import { openSides, way, type Miniatures, type Pen } from '../../ui/miniature'
import { around, crossOut, dots, fitting, labelOf } from '../miniatures'
import { petals, tufts } from './flowers'

const cream = '#fffdf6'

/** Paper on paper: something dark lies below, a little lower. */
function leaf(pen: Pen, gap: number, paint: Parameters<Pen['square']>[1], round = 0.4) {
  if (pen.fine) {
    const inset = pen.whole(gap)
    pen.box(
      { x: inset, y: inset + 0.8, width: 10 - 2 * inset, height: 10 - 2 * inset },
      'var(--shade)',
      round,
    )
  }
  pen.square(gap, paint, round)
}

/** Everything is cut from paper and grows. */
export const miniatures: Miniatures = {
  edge: 1 / 24,
  board(pen, game, columns, rows) {
    const round = (2 * 10) / pen.pixels
    const box = around(pen, columns, rows, 3)
    pen.box({ ...box, y: box.y + 12 / pen.pixels }, 'var(--shade)', round, 0.6)
    const lawn = game === 'snake' || game === 'pipes' || game === 'arrows'
    pen.box(box, lawn ? 'var(--lawn)' : 'var(--bed-paint)', round)
    if (game === 'snake') {
      for (const [x, y] of tufts(columns)) {
        pen.apart(x, y, () => pen.fill('M-3 2L-2 -2L0 1L1 -3L3 2Z', 'var(--tuft)'))
      }
    }
    if (game === 'sudoku' || game === 'nonogram') {
      const gap = 8 / pen.pixels
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const [x, y] = [column * 10 + gap, row * 10 + gap]
          pen.box({ x, y, width: 10 - 2 * gap, height: 10 - 2 * gap }, 'var(--square)', 0.4)
        }
      }
    }
  },
  mines(pen, cell) {
    const gap = 5 / pen.pixels
    switch (cell.kind) {
      case 'covered':
      case 'flag':
      case 'wrongFlag':
        leaf(pen, gap, 'var(--turf-0)')
        if (cell.kind !== 'covered') {
          if (!pen.fine) return pen.dot(5, 5, 3.2, '#e2553d')
          pen.line('M3.4 1.8V8.6', 'var(--pole)', 1, { cap: 'round' })
          pen.fill('M3.4 1.5L8.4 3.2L3.4 5.4Z', '#e2553d')
          if (cell.kind === 'wrongFlag') crossOut(pen, '#fff6e6')
          return
        }
        if (pen.fine)
          pen.fill('M5 7.4Q5 5 2.8 4.2Q2.8 6.6 5 7.4Q4.8 4.6 7.2 3Q7.6 6 5 7.4Z', 'var(--sprout)')
        return
      case 'open':
        pen.square(gap, 'var(--square)', 0.4)
        if (cell.near === 0) return
        if (pen.fine) return pen.words(cell.near, 6.6, `var(--near-${cell.near})`, { weight: 400 })
        return pen.dot(5, 5, 2.1, `var(--near-${cell.near})`)
      default:
        pen.square(gap, cell.kind === 'exploded' ? '#f6b73c' : 'var(--square)', 0.4)
        pen.dot(5, 3, 1.6, '#2b2420')
        pen.dot(5, 5.7, 3, '#d9452f')
        if (pen.fine)
          pen.line('M5 2.8V8.7M3.5 4.8h.01M6.5 4.8h.01M3.5 6.8h.01M6.5 6.8h.01', '#2b2420', 0.8, {
            cap: 'round',
          })
    }
  },
  merge(pen, power) {
    const paint = power ? ((power - 1) % 11) + 1 : 'wild'
    const late = (power ?? 0) > 11
    const dark = !late && [1, 2, 5, 11].includes(Number(paint))
    const colour = `var(--tile-${paint})`
    leaf(pen, 0.5, late ? `color-mix(in srgb, ${colour} 72%, #1d1a33)` : colour, 0.4)
    pen.apart(5, 5, () =>
      pen.fill(petals(Math.min(12, 3 + (power ?? 9)), 4.4, 1.3), '#fff', dark ? 0.34 : 0.2),
    )
    const label = labelOf(power)
    pen.words(label, fitting(label, 4.8, 14), dark ? '#20382b' : cream, { weight: 400 })
  },
  sudoku(pen, digit, given) {
    if (given) leaf(pen, 7 / pen.pixels, 'var(--card-paint)')
    pen.words(digit, 6.4, given ? 'var(--text)' : 'var(--own)', { weight: 400 })
  },
  nonogram(pen, ink) {
    if (ink) leaf(pen, 7 / pen.pixels, 'var(--nonogram-accent)')
  },
  pipes(pen, ends, wet) {
    const path = way(ends)
    pen.line(path, 'var(--bank)', 5, { cap: 'round' })
    pen.line(path, wet ? 'var(--water)' : 'var(--dry)', 2.8, { cap: 'round' })
    if (openSides(ends).length > 1) return
    if (!wet) {
      pen.dot(5, 5, 3, 'var(--leaf)')
      return pen.dot(5, 5, 1.6, 'var(--petal)')
    }
    pen.apart(5, 5, () => pen.fill(petals(6, 4.8, 2), 'var(--petal)'))
    pen.dot(5, 5, 1.4, '#ffe59a')
  },
  snake(pen, { ends, head, food }) {
    if (food) {
      pen.apart(5, 5, () => {
        pen.fill(
          'M0 5C-3 3.6 -4.3 0.8 -3.9 -1.200C-3.5 -3.1 -1.4 -3.3 0 -2.700C1.4 -3.3 3.5 -3.1 3.9 -1.200C4.3 0.8 3 3.6 0 5Z',
          '#dc4437',
        )
        pen.fill('M-3 -3.400Q0 -5.2 3 -3.400Q1.5 -1.6 0 -2Q-1.5 -1.6 -3 -3.400Z', 'var(--leaf)')
      })
      return
    }
    pen.line(way(ends), 'var(--skin)', 5)
    pen.dot(5, 5, 4.9, head ? 'var(--face)' : 'var(--skin)')
    if (head) {
      pen.dot(3.4, 4.6, 1.5, cream)
      pen.dot(6.6, 4.6, 1.5, cream)
      pen.dot(3.4, 4.6, 0.8, '#26302a')
      pen.dot(6.6, 4.6, 0.8, '#26302a')
    } else {
      pen.dot(5, 5, 3.3, 'var(--skin-light)')
      pen.dot(5, 5, 1.2, 'var(--skin-spot)')
    }
  },
  arrows: {
    line: 'var(--strip)',
    inside: 'color-mix(in srgb, var(--strip) 70%, white)',
  },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 1.2, y: 10, width: 2.4, height: 84 }, 'var(--stem)', 1.2),
    floor(pen) {
      pen.box({ x: 0, y: 93, width: 100, height: 4 }, 'var(--shade)', 2)
      pen.box({ x: 0, y: 92.5, width: 100, height: 3.6 }, 'var(--hill-4)', 1.8)
    },
    disk(pen, box, disk) {
      const round = box.height / 10
      if (pen.pixels > 8) pen.box({ ...box, y: box.y + 1 }, 'var(--shade)', round)
      pen.box(box, `var(--disk-${(disk - 1) % 8})`, round)
      if (disk % 2) return
      const wide = { ...box, x: box.x + box.height / 2, width: box.width - box.height }
      dots(pen, wide, '#fff', Math.max(3, box.height * 0.6), 0.9, 0.7)
    },
  },
}
