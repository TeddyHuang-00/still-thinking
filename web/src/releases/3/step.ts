import type { Step } from '../steps'

type Part = Record<string, unknown>

/** A list with something for each game, of which there is another one now. */
const longer = (list: unknown, more: unknown) => [...(list as unknown[]), more]

const stock = (old: unknown) => ({ ...(old as Part), signals: 0 })

const tally = (old: unknown) => {
  const { solved, byHand, byBots, ...rest } = old as Part
  return { ...rest, solved: longer(solved, 0), byHand: stock(byHand), byBots: stock(byBots) }
}

/** A desk without a board. The game lays one out as soon as it is open. */
const arrows = {
  size: 'small',
  twisted: false,
  board: { grid: { width: 5, height: 5, wraps: false }, arrows: [], ties: [], gone: [] },
  links: [],
  chain: 0,
  longest: 0,
  grace: 0,
  force: 0,
  bumps: 0,
  number: 0,
  solved: 0,
}

const hooks = { slots: [], clock: 0, wins: 0, longest: 0 }

/** Another game, and the hooks that come with it. */
const step: Step = (game) => {
  const { build, helpers, power, records, settings, volumes } = game as Record<string, Part>
  const form = build!.form as Part
  const { number, perks } = volumes as { number: number; perks: string[] }
  // Who has inherited everything there was would miss a turn otherwise.
  const missed = number > perks.length + 1
  return {
    ...game,
    stock: stock(game.stock),
    build: { ...build, form: { ...form, training: longer(form.training, 0) } },
    helpers: { on: longer(helpers!.on, true), due: longer(helpers!.due, 0) },
    power: { ...power, surges: longer(power!.surges, { left: 0, lasts: 0 }) },
    records: {
      ...records,
      edition: tally(records!.edition),
      earlier_editions: tally(records!.earlier_editions),
      earlier_volumes: tally(records!.earlier_volumes),
    },
    settings: { ...settings, picks: { ...(settings!.picks as Part), arrows: null } },
    volumes: { ...volumes, perks: missed ? [...perks, 'echo'] : perks },
    arrows,
    hooks,
  }
}

export default step
