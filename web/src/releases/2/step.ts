import type { Step } from '../steps'

/** Nobody has chosen anything yet that the next versions could go by. */
const settings = {
  picks: {
    mines: null,
    density: null,
    disks: null,
    sudoku: null,
    grade: null,
    pipes: null,
    nonogram: null,
    plot: null,
  },
  wishes: { plugs: [], queue: [], speed: null },
}

/** The game remembers which news the player has read, and which skills are switched off. */
const step: Step = ({ build, ...game }) => ({
  ...game,
  build: { ...(build as object), resting: [] },
  settings,
  news: 1,
})

export default step
