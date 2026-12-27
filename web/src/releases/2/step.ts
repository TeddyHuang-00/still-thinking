import type { Step } from '../steps'

/** The game remembers which news the player has read. */
const step: Step = (game) => ({ ...game, news: 1 })

export default step
