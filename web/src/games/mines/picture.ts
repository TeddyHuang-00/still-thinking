import type { MinesPicture, View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'
import { readCell } from './cell'

/** Use the same transpose as the player's board when it lies on its side. */
export function picture({ width, cells }: MinesPicture, turned = false): Picture {
  const columns = turned ? cells.length / width : width
  const keys = Array.from(cells, (cell, at) => {
    if (!turned) return cell.charCodeAt(0)
    return cells.charCodeAt((at % columns) * width + Math.floor(at / columns))
  })
  return { columns, keys }
}

/** The board of the player. */
export const own = ({ mines }: View): MinesPicture => mines

export const read = (key: number) => readCell(String.fromCharCode(key))
