import type { MinesPicture, View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'
import { readCell } from './cell'

/** A character for each square, by which a bot's board is drawn. */
export const picture = ({ width, cells }: MinesPicture): Picture => ({
  columns: width,
  keys: Array.from(cells, (character) => character.charCodeAt(0)),
})

/** The board of the player. */
export const own = ({ mines }: View): MinesPicture => mines

export const read = (key: number) => readCell(String.fromCharCode(key))
