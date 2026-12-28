import type { ArrowsPicture } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'

/** Where the arrows of a bot lead on each square. A head has 16 added, and points away from its neck. */
export const picture = ({ width, cells }: ArrowsPicture): Picture => ({
  columns: width,
  keys: cells,
})
