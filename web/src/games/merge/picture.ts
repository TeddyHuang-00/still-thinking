import type { Picture } from '../../ui/miniature'
import { WILD } from './tile'

/** The power of two on each square of a bot's board. */
export const picture = (cells: number[]): Picture => ({
  columns: Math.sqrt(cells.length),
  keys: cells,
})

export const read = (key: number) => (key === WILD ? undefined : key)
