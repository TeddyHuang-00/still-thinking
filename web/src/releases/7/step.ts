import type { Step } from '../steps'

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

const step: Step = (game) => ({ ...game, password, reversi, life })

export default step
