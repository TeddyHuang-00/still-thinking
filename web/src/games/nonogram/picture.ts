import type { Picture } from '../../ui/miniature'

/** Which squares a bot has filled. */
export const picture = (cells: string): Picture => ({
  columns: Math.sqrt(cells.length),
  keys: Array.from(cells, (cell) => (cell === '#' ? 1 : 0)),
})
