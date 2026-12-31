import type { View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'
import { WILD } from './tile'

/** The power of two on each square of a bot's board. */
export const picture = (cells: number[]): Picture => ({
  columns: Math.sqrt(cells.length),
  keys: cells,
})

/** The board of the player. */
export function own({ merge }: View): number[] | undefined {
  if (!merge) return undefined
  const { side, tiles } = merge.board
  const cells = Array<number>(side * side).fill(0)
  for (const { cell, power } of tiles) cells[cell] = power
  return cells
}

export const read = (key: number) => (key === WILD ? undefined : key)
