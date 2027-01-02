import { games, guests, type Play } from '../engine/games'
import type { Stock, Upgrade } from '../engine/protocol'

const pages = [...games, ...guests]

/** Only upgrades without a game in their name need a separate entry. */
type Shared = Exclude<Upgrade, `${Play}${string}`>
const owners: Partial<Record<Upgrade, Play>> = {
  plug: 'snake',
  voltage: 'snake',
  surge: 'snake',
  nights: 'tower',
  overtime: 'tower',
  calendar: 'tower',
  queue: 'tower',
  habits: 'mines',
  studyLines: 'sudoku',
  studyPairs: 'sudoku',
  studyWings: 'sudoku',
  studyPractice: 'sudoku',
  studyTempo: 'sudoku',
  studyOffices: 'sudoku',
  studyShifts: 'sudoku',
  studyReviews: 'sudoku',
  main: 'pipes',
  mainStrength: 'pipes',
  hooks: 'arrows',
  hookEffects: 'arrows',
  hookEvents: 'arrows',
  hookGain: 'arrows',
  hookRelay: 'arrows',
} satisfies Record<Shared, Play>

/** Keep each result. The shop filters every offer again as prices change. */
export function gameOf(upgrade: Upgrade): Play {
  if (owners[upgrade]) return owners[upgrade]
  const game = pages.find((page) => upgrade.startsWith(page))
  if (!game) throw new Error(`No game for ${upgrade}`)
  owners[upgrade] = game
  return game
}

/** The resources that a price asks for. */
export const costs = (price: Stock) =>
  (Object.keys(price) as (keyof Stock)[]).filter((name) => price[name] > 0)

/** Research changes every game, so it has a place of its own on its page. */
export const isResearch = (upgrade: Upgrade) => upgrade.startsWith('study')

/** The page that sells an upgrade. A game is opened from the one before it. */
export function soldOn(upgrade: Upgrade): Play {
  if (upgrade === 'mergeDesk') return 'mines'
  if (upgrade === 'towerDesk') return 'merge'
  if (upgrade === 'snakeDesk') return 'tower'
  return gameOf(upgrade)
}
