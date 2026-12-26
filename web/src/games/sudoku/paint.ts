import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'

/** Draws a bot's grid. Cells that were there from the start have 10 added. */
export function paint(
  context: CanvasRenderingContext2D,
  cells: number[],
  size: number,
  look: Palette,
) {
  const side = Math.sqrt(cells.length)
  const grid = lattice(context, size, side, side, look)
  const { accent } = look.games.sudoku
  cells.forEach((cell, index) => {
    const [column, row] = [index % side, Math.floor(index / side)]
    fill(context, grid, column, row, look.surface)
    if (cell > 10) fill(context, grid, column, row, look.text, 0.3 + (0.45 * (cell - 10)) / side)
    else if (cell > 0) fill(context, grid, column, row, accent, 0.4 + (0.6 * cell) / side)
  })
}
