import type { ArrowsPicture, View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'

/** Where the arrows of a bot lead on each square. A head has 16 added, and points away from its neck. */
export const picture = ({ width, cells }: ArrowsPicture): Picture => ({
  columns: width,
  keys: cells,
})

/** The board of the player. */
export function own({ arrows }: View): ArrowsPicture | undefined {
  if (!arrows) return undefined
  const { width, height } = arrows
  const cells = Array<number>(width * height).fill(0)
  for (const arrow of arrows.arrows) {
    if (arrow.gone) continue
    for (const [at, cell] of arrow.cells.slice(1).entries()) {
      const before = arrow.cells[at]!
      const [from, to] = [Math.min(before, cell), Math.max(before, cell)]
      const [there, back] = to - from === width ? [4, 1] : [2, 8]
      cells[from]! |= there
      cells[to]! |= back
    }
    cells[arrow.cells[0]!]! |= 16
  }
  return { width, cells }
}
