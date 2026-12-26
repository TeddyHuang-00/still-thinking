import type { MinesPicture } from '../../engine/protocol'
import type { Palette } from '../../themes/types'
import { fill, lattice } from '../../ui/draw'
import { readCell } from './cell'

/** Draws a bot's Minesweeper board. */
export function paint(
  context: CanvasRenderingContext2D,
  { width, cells }: MinesPicture,
  size: number,
  look: Palette,
) {
  const grid = lattice(context, size, width, cells.length / width, look)
  const { accent } = look.games.mines
  Array.from(cells, readCell).forEach((cell, index) => {
    const [column, row] = [index % width, Math.floor(index / width)]
    const put = (colour: string, opacity?: number) =>
      fill(context, grid, column, row, colour, opacity)
    put(look.surface)
    if (cell.kind === 'covered') put(accent, 0.4)
    else if (cell.kind === 'flag') put(accent)
    else if (cell.kind === 'exploded') put(look.danger)
    else if (cell.kind === 'mine') put(look.text)
    else if (cell.kind === 'open' && cell.near > 0) put(look.text, 0.08 + cell.near * 0.09)
  })
}
