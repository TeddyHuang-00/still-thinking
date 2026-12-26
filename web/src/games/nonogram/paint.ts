import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'

/** Draws a bot's picture. */
export function paint(
  context: CanvasRenderingContext2D,
  cells: string,
  size: number,
  look: Palette,
) {
  const side = Math.sqrt(cells.length)
  const grid = lattice(context, size, side, side, look)
  for (let cell = 0; cell < cells.length; cell++) {
    const ink = cells[cell] === '#'
    const [column, row] = [cell % side, Math.floor(cell / side)]
    fill(context, grid, column, row, ink ? look.games.nonogram.accent : look.surface)
  }
}
