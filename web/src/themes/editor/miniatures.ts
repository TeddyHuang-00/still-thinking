import { way, type Miniatures } from '../../ui/miniature'
import { around, crossOut, fitting, labelOf, tile, tray } from '../miniatures'

/** Numbers and tiles in the colours of code, as on the boards. */
const numbers = ['', 'tower', 'mines', '', 'sudoku', 'merge', 'pipes', 'nonogram', 'snake']
const tiles = ['tower', 'pipes', 'mines', 'arrows', 'snake', 'merge', 'nonogram', 'sudoku']
const near = (count: number) =>
  numbers[count] ? `var(--${numbers[count]}-accent)` : 'var(--danger)'
const tone = (colour: string, share: number) =>
  `color-mix(in srgb, ${colour} ${share}%, var(--surface))`

/** As in the overview at the edge of an editor: small, flat and still in the right colours. */
export const miniatures: Miniatures = {
  edge: 1 / 60,
  board(pen, game, columns, rows) {
    if (game === 'merge')
      return tray(pen, columns, rows, 'color-mix(in srgb, var(--text) 5%, transparent)', 4)
    const round = (4 * 10) / pen.pixels
    pen.box(around(pen, columns, rows, 1), 'var(--shut-line)', round)
    pen.box(around(pen, columns, rows), 'var(--surface)', round)
  },
  mines(pen, cell) {
    const shut = cell.kind === 'covered' || cell.kind === 'flag' || cell.kind === 'wrongFlag'
    const edge = pen.fine ? 'var(--shut-line)' : tone('var(--text)', 24)
    tile(pen, shut ? edge : tone('var(--text)', 4), 1)
    if (cell.kind === 'exploded') tile(pen, tone('var(--danger)', 35), 1)
    // The second fill starts one pixel inside the edge, leaving the border visible.
    if (shut && pen.fine) pen.square(20 / pen.pixels, 'var(--shut)', 0.8)
    if (cell.kind === 'covered') return
    if (cell.kind === 'open') {
      if (cell.near === 0) return
      if (pen.fine) return pen.words(cell.near, 6, near(cell.near), { font: 'body', weight: 600 })
      // Like a word that is too small to read.
      pen.box({ x: 2, y: 3.4, width: 6, height: pen.whole(3, 1) }, near(cell.near), 0, 0.8)
    } else if (shut) {
      const wrong = cell.kind === 'wrongFlag'
      const colour = wrong ? 'var(--text-soft)' : 'var(--danger)'
      if (pen.fine) pen.fill('M3.6 1.8L8 3.6L3.6 5.4V8.4H2.8V1.8Z', colour)
      else pen.square(1.6, colour, 1)
      if (wrong) crossOut(pen, 'var(--danger)')
    } else pen.dot(5, 5, 2.8, 'var(--danger)')
  },
  merge(pen, power) {
    const colour = `var(--${tiles[((power ?? 1) - 1) % tiles.length]}-accent)`
    const solid = (power ?? 0) > tiles.length
    const label = power ? labelOf(power) : '*'
    pen.square(0.5, power ? tone(colour, solid ? 100 : 48) : 'var(--text)', 1.4)
    if (power && !solid) pen.square(0.5 + 10 / pen.pixels, tone(colour, 11), 1)
    const paint = power && !solid ? colour : 'var(--background)'
    pen.words(label, fitting(label, 4.2, 12.5), paint, { font: 'body', weight: 600 })
  },
  sudoku(pen, digit, given) {
    const paint = given ? 'var(--text)' : 'var(--sudoku-accent)'
    pen.words(digit, 7.4, paint, { font: 'body', weight: given ? 700 : 400 })
  },
  nonogram(pen, ink) {
    if (ink) tile(pen, 'var(--nonogram-accent)', 1.4)
    else pen.dot(5, 5, 0.6, 'var(--line)')
  },
  pipes(pen, ends, wet) {
    const paint = wet ? 'var(--pipes-accent)' : tone('var(--text)', 42)
    pen.line(way(ends), paint, wet ? 1.8 : 1.3)
    if (![1, 2, 4, 8].includes(ends)) return
    pen.dot(5, 5, 2.4, paint)
    if (!wet) pen.dot(5, 5, 1.2, 'var(--surface)')
  },
  snake(pen, { ends, head, food }) {
    if (food) return pen.dot(5, 5, 2.8, 'var(--string)')
    pen.line(way(ends), 'var(--snake-accent)', 6, { cap: head ? 'butt' : 'round' })
    if (!head) return
    pen.square(1, 'var(--snake-accent)', 2)
    pen.dot(5, 5, 1.5, 'var(--snake-on-accent)')
  },
  arrows: { line: tone('var(--arrows-accent)', 88) },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 0.6, y: 12, width: 1.2, height: 81 }, 'var(--line)'),
    floor: (pen) => pen.box({ x: 1, y: 93, width: 98, height: 2 }, 'var(--shut-line)', 1),
    disk(pen, box, disk) {
      const accent = 'var(--tower-accent)'
      const round = Math.min(2, box.height / 3)
      pen.box(box, disk % 2 ? accent : tone(accent, 60), round)
      if (disk % 2 || box.height < 3) return
      const thin = 0.8
      pen.box(
        {
          x: box.x + thin,
          y: box.y + thin,
          width: box.width - 2 * thin,
          height: box.height - 2 * thin,
        },
        tone(accent, 15),
        round,
      )
    },
  },
}
