import { way, type Miniatures } from '../../ui/miniature'
import { around, crossOut, fitting, flag, labelOf, lines, tile, tray } from '../miniatures'

const tone = (game: string, share: number) =>
  `color-mix(in srgb, var(--${game}-accent) ${share}%, var(--surface))`

/** Smooth, with light from above, and without frames. */
export const miniatures: Miniatures = {
  edge: 1 / 60,
  board(pen, game, columns, rows) {
    if (game === 'merge')
      return tray(pen, columns, rows, 'color-mix(in srgb, var(--text) 6%, transparent)')
    const round = (5 * 10) / pen.pixels
    pen.box(around(pen, columns, rows, 1), 'var(--line)', round)
    pen.box(around(pen, columns, rows), 'var(--surface)', round)
    pen.context.save()
    if (['mines', 'sudoku', 'nonogram'].includes(game)) lines(pen, columns, rows, 'var(--line)')
    pen.context.restore()
  },
  mines(pen, cell) {
    switch (cell.kind) {
      case 'covered':
        return tile(pen, pen.shade([tone('mines', 36), tone('mines', 21)]))
      case 'flag':
        tile(
          pen,
          pen.shade(['color-mix(in srgb, var(--mines-accent) 80%, white)', 'var(--mines-accent)']),
        )
        if (pen.fine) {
          pen.line(flag.pole, 'var(--mines-on-accent)', 0.7, { cap: 'round' })
          pen.fill(flag.pennant, 'var(--mines-on-accent)')
        }
        return
      case 'wrongFlag':
        pen.line(flag.pole, 'var(--mines-accent)', 0.7, { cap: 'round' })
        pen.fill(flag.pennant, 'var(--mines-accent)')
        return crossOut(pen, 'var(--danger)')
      case 'open':
        if (cell.near === 0) return
        if (pen.fine) {
          return pen.words(cell.near, 6.2, tone('mines', 100 - cell.near * 5), { font: 'body' })
        }
        return pen.dot(5, 5, 1.4 + cell.near * 0.35, 'var(--text)', 0.35 + cell.near * 0.08)
      default:
        if (cell.kind === 'exploded') tile(pen, 'var(--danger)', 1)
        return pen.dot(5, 5, 2.6, cell.kind === 'exploded' ? 'var(--background)' : 'var(--text)')
    }
  },
  merge(pen, power) {
    const strength = Math.min(((power ?? 1) - 1) / 9, 1)
    const solid = strength >= 0.5
    const share = solid ? 80 + 20 * strength : 10 + 60 * strength
    const label = labelOf(power)
    pen.square(0.5, power ? tone('merge', Math.min(100, share + 25)) : 'var(--text)', 1.6)
    pen.square(
      0.8,
      power
        ? pen.shade([
            `color-mix(in srgb, white 16%, ${tone('merge', share)})`,
            tone('merge', share),
          ])
        : 'var(--text)',
      1.4,
    )
    pen.words(
      label,
      fitting(label, 4.4, 13),
      power ? (solid ? 'var(--merge-on-accent)' : 'var(--text)') : 'var(--background)',
      { font: 'body' },
    )
  },
  sudoku(pen, digit, given) {
    const paint = given ? 'var(--text)' : 'var(--sudoku-accent)'
    pen.words(digit, 6.6, paint, { weight: given ? 800 : 500, font: 'body' })
  },
  nonogram(pen, ink) {
    if (!ink) return
    tile(
      pen,
      pen.shade([
        'color-mix(in srgb, var(--nonogram-accent) 82%, white)',
        'var(--nonogram-accent)',
      ]),
      1.4,
    )
  },
  pipes(pen, ends, wet) {
    const paint = wet
      ? 'var(--pipes-accent)'
      : 'color-mix(in srgb, var(--text) 45%, var(--surface))'
    pen.line(way(ends), paint, wet ? 2.6 : 2)
    if ([1, 2, 4, 8].includes(ends)) pen.dot(5, 5, 2.2, paint)
  },
  snake(pen, { ends, head, food }) {
    if (food) return pen.dot(5, 5, 3, 'var(--text)')
    pen.line(way(ends), 'var(--snake-accent)', 6.6, { cap: head ? 'butt' : 'round' })
    if (!head) return
    pen.square(0.6, 'var(--snake-accent)', 2.4)
    pen.dot(5, 5, 1.8, 'var(--snake-on-accent)')
  },
  arrows: { line: 'color-mix(in srgb, var(--arrows-accent) 82%, var(--text))' },
  tower: {
    peg: (pen, x) =>
      pen.box({ x: x - 0.7, y: 12, width: 1.4, height: 81 }, 'var(--tower-accent)', 0.7, 0.35),
    floor: (pen) => pen.box({ x: 1, y: 93, width: 98, height: 2.6 }, 'var(--line)', 1.3),
    disk(pen, box, disk) {
      const round = box.height / 2
      const accent = 'var(--tower-accent)'
      if (disk % 2 === 0) {
        pen.box(box, tone('tower', 78), round)
        const thin = 0.9
        pen.box(
          {
            x: box.x + thin,
            y: box.y + thin,
            width: box.width - 2 * thin,
            height: Math.max(0.5, box.height - 2 * thin),
          },
          tone('tower', 24),
          round,
        )
      } else
        pen.box(box, pen.shade([`color-mix(in srgb, white 26%, ${accent})`, accent], box), round)
    },
  },
}
