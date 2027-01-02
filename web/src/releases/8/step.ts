import type { Step } from '../steps'

/** Keep every board and all purchased helpers. Challenges and remapping are opt-in. */
const step: Step = (game) => ({
  ...game,
  controls: {
    bindings: [],
    noHelp: { games: Array(8).fill(false), password: false, reversi: false, life: false },
  },
  tower: { ...game.tower, solo: false },
  // v7's wait may already include thinking time. Preserve it exactly.
  reversi: { ...game.reversi, pause: 0 },
})

export default step
