import type { PipesPicture, View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'

/** The ends of each pipe of a bot. Tiles that carry water have 16 added. */
export const picture = ({ width, tiles }: PipesPicture): Picture => ({
  columns: width,
  keys: tiles,
})

/** The board of the player. */
export const own = ({ pipes }: View): PipesPicture | undefined =>
  pipes
    ? {
        width: pipes.width,
        tiles: pipes.tiles.map((ends, at) => ends + (pipes.reach[at] === null ? 0 : 16)),
      }
    : undefined
