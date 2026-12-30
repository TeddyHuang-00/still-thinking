import type { Step } from '../steps'

/** No lock yet. The game puts one up as soon as there are enough games for it. */
const password = {
  cracked: 0,
  choices: [],
  code: [],
  slots: [],
  won: null,
  guesses: [],
  helped: false,
  open: false,
  prize: { ore: 0, alloy: 0, hours: 0, charge: 0, insight: 0, flow: 0, plates: 0, signals: 0 },
  alone: true,
  wait: 0,
}

const step: Step = (game) => ({ ...game, password })

export default step
