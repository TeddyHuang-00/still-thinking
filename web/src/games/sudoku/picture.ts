import type { View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'

/** The digits of a bot's grid. Those that were there from the start have 10 added. */
export const picture = (cells: number[]): Picture => ({
  columns: Math.sqrt(cells.length),
  keys: cells,
})

/** The grid of the player. */
export const own = ({ sudoku }: View) =>
  sudoku?.digits.map((digit, at) => (sudoku.given[at] ? digit + 10 : digit))
