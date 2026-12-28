import { way, type Miniatures } from '../../ui/miniature'
import { around, labelOf, lines } from '../miniatures'

const tone = (accent: string, share: number) =>
  `color-mix(in srgb, var(--${accent}-accent) ${share}%, var(--surface))`

/** Coloured squares and nothing else. */
export const miniatures: Miniatures = {
  edge: 1 / 60,
  board(pen, _, columns, rows) {
    pen.box(around(pen, columns, rows, 2), 'var(--text)')
    pen.box(around(pen, columns, rows), 'var(--surface)')
    lines(pen, columns, rows, 'var(--line)')
  },
  mines(pen, cell) {
    if (cell.kind === 'covered') pen.square(0, tone('mines', 40))
    else if (cell.kind === 'flag') pen.square(0, 'var(--mines-accent)')
    else if (cell.kind === 'exploded') pen.square(0, 'var(--danger)')
    else if (cell.kind !== 'open') pen.square(0, 'var(--text)')
    else if (cell.near) pen.square(0, 'var(--text)', 0, 0.08 + cell.near * 0.09)
  },
  merge(pen, power) {
    pen.square(0, tone('merge', Math.min(100, (power ?? 11) * 9)))
    if (pen.fine) pen.words(labelOf(power), 4, 'var(--text)')
  },
  sudoku(pen, digit, given) {
    pen.words(digit, 7, given ? 'var(--text)' : 'var(--sudoku-accent)')
  },
  nonogram(pen, ink) {
    if (ink) pen.square(0, 'var(--nonogram-accent)')
  },
  pipes(pen, ends, wet) {
    pen.line(way(ends), wet ? 'var(--pipes-accent)' : 'var(--text-soft)', 3)
  },
  snake(pen, { ends, head, food }) {
    if (food) pen.square(2, 'var(--text)')
    else pen.line(way(ends), 'var(--snake-accent)', 7, { cap: 'round' })
    if (head) pen.dot(5, 5, 4.2, 'var(--text)')
  },
  arrows: { line: 'var(--arrows-accent)' },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 0.8, y: 10, width: 1.6, height: 83 }, 'var(--line)'),
    floor: (pen) => pen.box({ x: 0, y: 93, width: 100, height: 2 }, 'var(--text)'),
    disk: (pen, box, disk) => pen.box(box, tone('tower', disk % 2 ? 100 : 50)),
  },
}
