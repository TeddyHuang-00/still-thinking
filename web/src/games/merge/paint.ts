import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'
import { face } from './tile'

/** Draws a bot's 2048 board, given the power of two in each cell. */
export function paint(
  context: CanvasRenderingContext2D,
  cells: number[],
  size: number,
  look: Palette,
) {
  const side = Math.sqrt(cells.length)
  const grid = lattice(context, size, side, side, look)
  const { accent, onAccent } = look.games.merge
  const letters = getComputedStyle(context.canvas).fontFamily
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  cells.forEach((power, index) => {
    const [column, row] = [index % side, Math.floor(index / side)]
    fill(context, grid, column, row, look.surface)
    if (power === 0) return
    const ink = Math.min(power / 11, 1)
    fill(context, grid, column, row, accent, ink)
    const label = face(power)
    context.font = `700 ${(grid.square * Math.min(0.5, 1.5 / label.length)).toFixed(1)}px ${letters}`
    context.fillStyle = ink > 0.6 ? onAccent : look.text
    context.fillText(
      label,
      grid.left + (column + 0.5) * grid.square,
      grid.top + (row + 0.54) * grid.square,
    )
  })
}
