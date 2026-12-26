import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'

/** Towards the head, for each part of a body. */
const steps: Record<string, [number, number]> = {
  '<': [-1, 0],
  '>': [1, 0],
  '^': [0, -1],
  v: [0, 1],
}

/** Draws a bot's court. See `Court::picture` in the engine for the characters. */
export function paint(
  context: CanvasRenderingContext2D,
  cells: string,
  size: number,
  look: Palette,
) {
  const side = Math.sqrt(cells.length)
  const grid = lattice(context, size, side, side, look)
  const { square, left, top } = grid
  const { accent } = look.games.snake
  context.fillStyle = look.surface
  context.fillRect(left, top, side * square, side * square)
  const middle = (column: number, row: number): [number, number] => [
    left + (column + 0.5) * square,
    top + (row + 0.5) * square,
  ]
  context.strokeStyle = accent
  context.lineWidth = square * 0.72
  context.lineCap = 'round'
  context.beginPath()
  for (let at = 0; at < cells.length; at++) {
    const [column, row] = [at % side, Math.floor(at / side)]
    const step = steps[cells[at]!]
    if (step) {
      context.moveTo(...middle(column, row))
      context.lineTo(...middle(column + step[0], row + step[1]))
    } else if (cells[at] === 'o') {
      fill(context, grid, column, row, look.text)
    }
  }
  context.stroke()
  const head = cells.indexOf('H')
  const [x, y] = middle(head % side, Math.floor(head / side))
  context.fillStyle = look.text
  context.beginPath()
  context.arc(x, y, square * 0.42, 0, 2 * Math.PI)
  context.fill()
}
