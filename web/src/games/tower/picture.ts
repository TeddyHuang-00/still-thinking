import type { View } from '../../engine/protocol'
import type { Picture } from '../../ui/miniature'

/** The disks on each peg of a bot, from the bottom up. */
export const picture = (pegs: number[][]): Picture => ({ pegs })

/** The pegs of the player. */
export const own = ({ tower }: View) => tower?.board.pegs
