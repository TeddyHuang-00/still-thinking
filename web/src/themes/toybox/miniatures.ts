import { openSides, way, type Miniatures, type Pen } from '../../ui/miniature'
import { around, crossOut, dots, fitting, labelOf } from '../miniatures'

const burnt = '#43210d'
const cream = '#fffaf0'
const maple = ['#fdebc8', '#eccb98']
const shadow = 'rgb(50 22 5 / 50%)'

/** A block with its shadow, light on the upper edge and a front below. */
function block(pen: Pen, gap: number, stops: string[], round = 1.6, front = 0) {
  const inset = pen.whole(gap)
  const side = 10 - 2 * inset
  const thin = 10 / pen.pixels
  if (pen.fine) pen.box({ x: inset, y: inset + thin, width: side, height: side }, shadow, round)
  pen.square(gap, pen.shade(stops), round)
  if (!pen.fine) return
  const { context } = pen
  context.save()
  const shape = new Path2D()
  shape.roundRect(inset, inset, side, side, round)
  context.clip(shape)
  if (front) pen.box({ x: 0, y: 10 - inset - front, width: 10, height: front }, 'black', 0, 0.22)
  pen.box({ x: 0, y: inset, width: 10, height: thin }, 'white', 0, 0.45)
  context.restore()
}

const painted = (colour: string) => [`color-mix(in srgb, ${colour} 82%, white)`, colour]

/** Wood, felt and paint, with the light from the upper left. */
export const miniatures: Miniatures = {
  edge: 1 / 18,
  board(pen, game, columns, rows) {
    const box = around(pen, columns, rows, 3)
    const round = (5 * 10) / pen.pixels
    const thin = 10 / pen.pixels
    const felt = ['mines', 'snake', 'merge'].includes(game)
    pen.box({ ...box, y: box.y + thin }, shadow, round)
    pen.box(box, felt ? 'var(--felt-rim)' : pen.shade(['#cfa56b', '#b78a51'], box), round)
    const bed = around(pen, columns, rows, 1)
    if (felt) pen.box(bed, pen.shade(['var(--felt-1)', 'var(--felt-2)'], bed), round / 2)
    if (game === 'nonogram') {
      dots(pen, around(pen, columns, rows), 'var(--drill)', 10, 1.3)
    }
    if (game === 'sudoku') {
      const gap = 8 / pen.pixels
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const [x, y] = [column * 10 + gap, row * 10 + gap]
          pen.box({ x, y, width: 10 - 2 * gap, height: 10 - 2 * gap }, 'var(--hole)', 1.6)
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
        block(pen, gap, maple, 2.2)
        if (cell.kind === 'covered') return
        if (!pen.fine) return pen.square(2, '#d0402a', 1)
        pen.line('M3.3 1.8V8.4', '#6b4022', 1.1, { cap: 'round' })
        pen.fill('M3.3 1.5Q6 1.6 8.3 3.500Q6 5.2 3.3 5.300Z', '#d0402a')
        if (cell.kind === 'wrongFlag') crossOut(pen, '#3a1d0c')
        return
      case 'open':
        pen.square(gap, '#08120c', 2, cell.near ? 0.32 : 0.12)
        if (cell.near === 0) return
        if (pen.fine) return pen.words(cell.near, 6.8, `var(--near-${cell.near})`)
        return pen.dot(5, 5, 2.2, `var(--near-${cell.near})`)
      default:
        pen.square(
          gap,
          cell.kind === 'exploded' ? '#f0812f' : '#08120c',
          2,
          cell.kind === 'exploded' ? 1 : 0.32,
        )
        pen.line('M6.5 3.500Q7.5 1.6 8.6 1.8', '#d9b27c', 0.9, { cap: 'round' })
        pen.dot(4.7, 5.8, 3.1, '#1f2226')
        pen.dot(3.5, 4.7, 0.8, '#aeb7c0')
    }
  },
  merge(pen, power) {
    const paint = power ? ((power - 1) % 11) + 1 : 'wild'
    const late = (power ?? 0) > 11
    const dark = !late && [1, 2, 11].includes(Number(paint))
    const colour = power ? `var(--tile-${paint})` : '#7a4b96'
    const stops = power
      ? painted(late ? `color-mix(in srgb, ${colour} 45%, #2b1509)` : colour)
      : ['#c9432c', '#d98a2b', '#2f7a78', '#7a4b96']
    block(pen, 0.5, stops, 1.4, 0.8)
    const label = labelOf(power)
    pen.words(label, fitting(label, 5, 14.5), dark ? '#2f1608' : cream, { y: 4.8 })
  },
  sudoku(pen, digit, given) {
    block(pen, 7 / pen.pixels, given ? maple : painted('#2f6f9c'))
    pen.words(digit, 6.2, given ? burnt : cream)
  },
  nonogram(pen, ink) {
    if (!ink) return
    block(pen, 6 / pen.pixels, painted('var(--nonogram-accent)'), 2.6, 0.6)
    pen.dot(3.5, 3.3, 0.9, 'white', 0.7)
  },
  pipes(pen, ends, wet) {
    const path = way(ends)
    pen.line(path, 'var(--channel-dark)', 5.4, { cap: 'round' })
    pen.line(path, 'var(--channel)', 4.4, { cap: 'round' })
    const inside = wet ? '#3f9fd0' : 'var(--groove)'
    const cup = openSides(ends).length === 1
    if (cup) {
      pen.dot(5, 5, 3.7, 'var(--channel-dark)')
      pen.dot(5, 5, 3.2, 'var(--channel)')
    }
    pen.line(path, inside, 2.4, { cap: 'round' })
    if (!cup) return
    pen.dot(5, 5, 2.4, inside)
    if (!wet) return
    pen.dot(4.6, 5.2, 1.7, '#ffd23f')
    pen.dot(6, 4.4, 1, '#ffe06a')
    if (pen.fine) pen.box({ x: 6.7, y: 4.1, width: 1, height: 0.7 }, '#f07a2a')
  },
  snake(pen, { ends, head, food }) {
    if (food) {
      pen.dot(5.6, 6.2, 3.8, shadow)
      pen.dot(5, 5.5, 3.7, '#d0402a')
      pen.line('M5 2.500Q5 1.2 6 0.6', '#6b4022', 1, { cap: 'round' })
      pen.fill('M5.6 1.700Q7 0 9 0.9Q7.9 2.6 5.6 1.700Z', '#6fae5a')
      return pen.dot(3.5, 4.4, 0.9, 'white', 0.7)
    }
    pen.dot(5.7, 6, 4.3, 'black', 0.3)
    pen.line(way(ends), '#e6d3a8', 1.4)
    pen.dot(5, 5, 4.7, head ? '#b3761b' : 'var(--bead-dark)')
    pen.dot(5, 5, 4.1, head ? '#efb23c' : 'var(--bead)')
    if (!head) {
      pen.dot(4.2, 4, 2.4, 'var(--bead-light)')
      return pen.dot(3.4, 3.2, 0.8, 'white', 0.85)
    }
    pen.dot(3.4, 4.6, 1.5, cream)
    pen.dot(6.6, 4.6, 1.5, cream)
    pen.dot(3.4, 4.6, 0.8, '#2a1709')
    pen.dot(6.6, 4.6, 0.8, '#2a1709')
  },
  arrows: {
    line: 'color-mix(in srgb, var(--arrows-accent) 60%, #2b1509)',
    inside: 'color-mix(in srgb, var(--arrows-accent) 74%, white)',
  },
  tower: {
    peg: (pen, x) => {
      const box = { x: x - 1.6, y: 9, width: 3.2, height: 85 }
      pen.box(box, pen.shade(['#f6dfb4', '#c69257'], { ...box, height: 0.1 }), 1.6)
    },
    floor(pen) {
      const box = { x: 0, y: 92.5, width: 100, height: 5.5 }
      pen.box({ ...box, y: 94 }, shadow, 1.6)
      pen.box(box, pen.shade(['#e9c78e', '#b98a50'], box), 1.6)
    },
    disk(pen, box, disk) {
      const colour = `var(--disk-${(disk - 1) % 8})`
      const round = Math.min(2.2, box.height * 0.4)
      const down = { ...box, width: 0 }
      pen.box(
        box,
        pen.shade(
          [
            `color-mix(in srgb, ${colour} 78%, white)`,
            colour,
            `color-mix(in srgb, ${colour} 68%, black)`,
          ],
          down,
        ),
        round,
      )
      if (disk % 2 || box.height < 3) return
      const thick = Math.max(0.6, box.height * 0.12)
      for (const at of [0.28, 0.64]) {
        pen.box(
          { x: box.x + 0.5, y: box.y + box.height * at, width: box.width - 1, height: thick },
          '#fff6e0',
          0,
          0.85,
        )
      }
    },
  },
}
