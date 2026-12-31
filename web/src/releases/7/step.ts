import type { Game, Step } from '../steps'

const none = { ore: 0, alloy: 0, hours: 0, charge: 0, insight: 0, flow: 0, plates: 0, signals: 0 }
const empty = '.'.repeat(18 * 18)

/** No lock yet. The game puts one up as soon as there are enough games for it. */
const password = {
  cracked: 0,
  choices: [],
  code: [],
  slots: [],
  won: null,
  guesses: [],
  sticky: null,
  helped: false,
  open: false,
  prize: none,
  alone: true,
  wait: 0,
}

/** Nobody to play against yet. */
const reversi = {
  won: 0,
  played: 0,
  board: null,
  last: none,
  prize: none,
  undone: 0,
  alone: true,
  wait: 0,
}

/** Nothing lives yet. */
const life = {
  best: 0,
  fields: 0,
  seeds: empty,
  run: null,
  crew: [0, 0, 0, 0, 0, 0, 0, 0],
  origin: empty,
  alone: true,
  wait: 3,
}

const sizes = ['small', 'medium', 'large', 'huge', 'expert']

/** The games, and what makes their boards larger. */
const larger = {
  sudoku: 'sudokuGrids',
  pipes: 'pipesWorks',
  nonogram: 'nonogramSizes',
  arrows: 'arrowsSizes',
}

/**
 * Agents used to have the largest boards of all, except in Minesweeper, where they had a setting
 * of their own. Now they play what the player plays, so the player's next boards become what
 * theirs were, and nobody earns less than before.
 */
const share = ({ owned, crews, settings, build }: Game): Game => {
  const { plot: wanted, ...picks } = settings.picks
  const { plot, ...orders } = crews.orders
  const grows = build.talents.includes('growth') && !build.resting.includes('growth')
  const pick = (game: string, size: unknown) => {
    if (owned[`${game}Crew`] > 0) picks[game] = grows ? null : size
  }
  for (const [game, tool] of Object.entries(larger)) pick(game, sizes[owned[tool] ?? 0])
  if (owned.towerCrew > 0) picks.disks = grows ? null : 3 + (owned.towerDisks ?? 0)
  if (owned.sudokuCrew > 0) picks.grade = null
  if (owned.minesCrew > 0) {
    Object.assign(picks, { mines: grows ? wanted : plot, density: 'usual' })
  }
  return { crews: { ...crews, orders }, settings: { ...settings, picks } }
}

/** Only the latest bug was still there. From now on they stay. */
const collect = ({ twist, ...volumes }: Game): Game => ({
  ...volumes,
  twisted: twist ? [twist] : [],
})

const step: Step = (game) => ({
  ...game,
  ...share(game),
  volumes: collect(game.volumes),
  password,
  reversi,
  life,
})

export default step
