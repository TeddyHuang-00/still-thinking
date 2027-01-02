import { way, type Miniatures, type Pen } from '../../ui/miniature'
import { around, crossOut, fitting, hatch, labelOf, lines } from '../miniatures'
import { outline } from './contours'
import { strokes } from './digits'

const hues = ['blue', 'teal', 'green', 'yellow', 'orange', 'red', 'pink', 'purple']
const bars = ['blue', 'teal', 'yellow', 'orange', 'green', 'red', 'pink', 'purple']
const mix = (hue: string, share: string, other = 'var(--surface)') =>
  `color-mix(in srgb, ${hue} ${share}, ${other})`
const text = { font: 'body', weight: 500 } as const

/** Points in a row of the map, of which some lie outside. */
const POINTS = 26
const BEYOND = 2
const LEVELS = [1, 0.84, 0.7, 0.57, 0.45, 0.34, 0.24, 0.15]

/** A map of the loss with two valleys, which is always the same. */
function land(pen: Pen, side: number) {
  const scale = side / (POINTS - 1 - 2 * BEYOND)
  const heights = Float64Array.from({ length: POINTS * POINTS }, (_, at) => {
    const [column, row] = [at % POINTS, Math.floor(at / POINTS)]
    if (row === 0 || column === 0 || row === POINTS - 1 || column === POINTS - 1) return 9
    const [x, y] = [column / POINTS, row / POINTS]
    const [across, down] = [x + 0.05 * Math.sin(8 * y), 1.1 * y + 0.05 * Math.sin(7 * x + 1.3)]
    const valley = (left: number, top: number) =>
      Math.exp(-14 * Math.hypot(across - left, down - top))
    return -Math.log(valley(0.3, 0.72) + valley(0.72, 0.36)) / 14
  })
  pen.box({ x: 0, y: 0, width: side, height: side }, 'var(--land-0)')
  LEVELS.forEach((level, at) => {
    const line = outline(heights, POINTS, level, scale, -BEYOND * scale)
    pen.fill(line, `var(--land-${at + 2})`)
    pen.line(line, 'var(--contour)', 6 / pen.pixels)
  })
}

/** The picture that a model has to complete: an evening by the sea. */
function scene(pen: Pen, side: number) {
  const box = { x: 0, y: 0, width: side, height: side }
  const { context } = pen
  context.save()
  context.scale(side / 280, side / 280)
  const down = (stops: string[], from: number, to: number) =>
    pen.shade(stops, { x: 0, y: from, width: 0, height: to - from })
  pen.fill('M0 0h280v280H0z', down(['#1d4f96', '#5c5db0', '#d85f88', '#f59a52'], 0, 200))
  pen.dot(157, 148, 46, '#ffc861', 0.35)
  pen.dot(157, 148, 30, '#ffc861')
  pen.fill('M0 174l45-51 33 34 39-51 51 62 42-36 70 44v104H0z', '#4a3f80')
  pen.fill('M0 196l56-34 70 28 70-30 84 36v84H0z', '#2b2c62')
  pen.fill('M0 202h280v78H0z', down(['#e58058', '#875695', '#25478a'], 202, 280))
  context.restore()
  return box
}

/** The figures of a paper, in the size of a thumbnail. */
export const miniatures: Miniatures = {
  edge: 1 / 60,
  board(pen, game, columns, rows) {
    pen.box(around(pen, columns, rows, 1), game === 'merge' ? 'var(--line)' : 'var(--text)')
    pen.box(around(pen, columns, rows), 'var(--surface)')
    if (game === 'snake') land(pen, columns * 10)
    else if (game === 'nonogram') scene(pen, columns * 10)
    else if (game === 'pipes') lines(pen, columns, rows, 'var(--line)')
    else if (game === 'sudoku') lines(pen, columns, rows, 'var(--line)')
  },
  mines(pen, cell) {
    const side = pen.fine ? 10 - 10 / pen.pixels : 10
    const patch = { x: 0, y: 0, width: side, height: side }
    if (cell.kind === 'open') {
      pen.box(patch, `var(--heat-${cell.near})`)
      if (pen.fine && cell.near) pen.words(cell.near, 5.6, `var(--on-heat-${cell.near})`, text)
      return
    }
    pen.box(patch, cell.kind === 'exploded' ? 'var(--mark)' : 'var(--unknown)')
    if (cell.kind === 'covered' || cell.kind === 'flag' || cell.kind === 'wrongFlag') {
      if (pen.fine) hatch(pen, patch, 'var(--hatch)', 50 / pen.pixels, 10 / pen.pixels)
      else pen.square(0, 'var(--hatch)', 0, 0.3)
      const mark = pen.fine ? 'M5 1.8L8.4 8H1.6Z' : 'M5 0.6L10 9.4H0Z'
      if (cell.kind === 'flag') pen.fill(mark, 'var(--mark)')
      if (cell.kind === 'wrongFlag') {
        pen.line(mark, 'var(--mark)', 0.8)
        crossOut(pen, 'var(--text)')
      }
      return
    }
    pen.line(
      'M2.8 2.8L7.2 7.2M7.2 2.8L2.8 7.2',
      cell.kind === 'exploded' ? 'white' : 'var(--text)',
      1.6,
    )
  },
  merge(pen, power) {
    const sheets = Math.max(0, (power ?? 1) - 1)
    const hue = power ? `var(--${hues[Math.max(0, power - 2) % hues.length]})` : 'var(--grey)'
    const full = (power ?? 0) > 10
    const step = Math.min(0.5, 2 / Math.max(1, sheets))
    const thin = 10 / pen.pixels
    const [width, height] = [7.2, 7.2]
    const sheet = (far: number, inside: string) => {
      const [x, y] = [0.4 + far, 2.4 - far]
      pen.box({ x, y, width, height }, full ? mix(hue, '45%', 'black') : hue)
      pen.box(
        { x: x + thin, y: y + thin, width: width - 2 * thin, height: height - 2 * thin },
        inside,
      )
    }
    // More sheets than there are pixels would only be a blot.
    const shown = Math.min(sheets, Math.floor(2 / Math.max(step, 2 * thin)))
    for (let at = shown; at > 0; at--) {
      sheet((at * step * sheets) / Math.max(1, shown), full ? hue : mix(hue, '38%'))
    }
    const face = power ? (full ? mix(hue, '68%', 'black') : mix(hue, 'var(--tint)')) : 'var(--text)'
    sheet(0, face)
    const label = labelOf(power)
    pen.words(
      label,
      fitting(label, 4, 11.5),
      full ? 'white' : power ? 'var(--text)' : 'var(--background)',
      { ...text, x: 4, y: 6 },
    )
  },
  sudoku(pen, digit, given) {
    const { context } = pen
    pen.square(0, given ? 'var(--sample)' : mix('var(--blue)', 'var(--tint)'))
    context.save()
    context.scale(10 / 28, 10 / 28)
    const paint = given ? 'var(--on-sample)' : 'var(--ink-blue)'
    for (const stroke of strokes[digit]!) pen.line(stroke, paint, 3, { cap: 'round' })
    context.restore()
  },
  nonogram(pen, ink) {
    if (ink) return
    pen.square(0, 'var(--masked)')
    const thin = 10 / pen.pixels
    pen.box({ x: 10 - thin, y: 0, width: thin, height: 10 }, 'var(--surface)', 0, 0.55)
    pen.box({ x: 0, y: 10 - thin, width: 10, height: thin }, 'var(--surface)', 0, 0.55)
  },
  pipes(pen, ends, wet) {
    const paint = wet ? 'var(--flowing)' : 'var(--idle)'
    pen.line(way(ends), paint, wet ? 1.5 : 1.1)
    const count = [1, 2, 4, 8].filter((side) => ends & side).length
    if (count === 2) return
    const leaf = count === 1
    pen.dot(5, 5, leaf ? 3.1 : 2.2, leaf && wet ? 'var(--green)' : paint)
    const inside = mix(leaf ? 'var(--green)' : 'var(--blue)', wet ? 'var(--tint)' : '0%')
    pen.dot(5, 5, leaf ? 2.4 : 1.5, inside)
  },
  snake(pen, { ends, head, food }) {
    if (food) {
      const star = 'M5 0.8L6.2 3.6L9.2 3.9L6.9 5.8L7.6 8.8L5 7.2L2.4 8.8L3.1 5.8L0.8 3.9L3.8 3.6Z'
      pen.fill(star, 'white')
      return pen.line(star, 'var(--trail)', 0.8)
    }
    pen.line(way(ends), 'var(--trail)', 1.4)
    pen.dot(5, 5, head ? 4.2 : 2.7, 'var(--trail)')
    pen.dot(5, 5, head ? 3.5 : 2, 'var(--dot)')
    if (head) pen.dot(5, 5, 1.2, 'white')
  },
  arrows: { line: 'var(--blue)', inside: mix('var(--blue)', 'var(--tint)') },
  tower: {
    peg: (pen, x) => pen.box({ x: x - 0.4, y: 10, width: 0.8, height: 83 }, 'var(--line)'),
    floor: (pen) => pen.box({ x: 0, y: 93, width: 100, height: pen.whole(1.2, 1) }, 'var(--text)'),
    disk(pen, box, disk) {
      const hue = `var(--${bars[(disk - 1) % bars.length]})`
      const thin = pen.whole(1, 1)
      const inside = {
        x: box.x + thin,
        y: box.y + thin,
        width: box.width - 2 * thin,
        height: box.height - 2 * thin,
      }
      pen.box(box, hue)
      if (inside.height <= 0) return
      pen.box(inside, mix(hue, 'var(--tint)'))
      if (disk % 2) hatch(pen, inside, mix(hue, '65%'), 3.6, 1)
    },
  },
}
