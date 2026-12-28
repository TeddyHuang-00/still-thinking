import type { Picture } from '../../ui/miniature'

/** The digits of a bot's grid. Those that were there from the start have 10 added. */
export const picture = (cells: number[]): Picture => ({
  columns: Math.sqrt(cells.length),
  keys: cells,
})
