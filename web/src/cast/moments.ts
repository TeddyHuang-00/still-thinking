import type { GameId, Upgrade, View } from '../engine/protocol'
import type { Effect } from '../sound/effects'
import { around, onBoard } from '../sound/cues'
import { isGame, type PageId } from '../engine/games'

/** What a host has something to say about. */
export type Moment =
  /** Goes on air, or a story begins, or the player comes back after a long time. */
  | 'hello'
  | 'meet'
  | 'back'
  /** Nothing has happened for a while. */
  | 'think'
  /** The player's own board */
  | 'win'
  | 'lose'
  | 'boom'
  | 'slip'
  | 'record'
  | 'buy'
  | 'arrival'
  | 'sticker'
  | 'turbo'
  | 'retrain'
  /** What the player does to the host. */
  | 'poke'
  | 'cheer'
  | 'ask'
  /** Thinks that nobody is listening. */
  | 'offAir'

export interface Happening {
  moment: Moment
  game?: GameId
  /** How great it is, if there is more than one kind. */
  size?: number
}

export interface Purchase {
  upgrade: Upgrade
  /** Levels before and after */
  from: number
  to: number
}

/** What sounds are for is worth a word, too, as long as it doesn't happen all the time. */
const board: Partial<Record<Effect, Moment>> = {
  boom: 'boom',
  win: 'win',
  record: 'record',
  memory: 'win',
  bank: 'win',
  lose: 'lose',
  crash: 'lose',
  stuck: 'lose',
  wrong: 'slip',
  snap: 'slip',
}
const world: Partial<Record<Effect, Moment>> = {
  handover: 'retrain',
  retrain: 'retrain',
  arrival: 'arrival',
  sticker: 'sticker',
  turbo: 'turbo',
  learn: 'buy',
  tool: 'buy',
  buy: 'buy',
}

/** What has just happened that somebody could talk about, on the page that is open. */
export function happenings(before: View, after: View, page: PageId): Happening[] {
  const found: Happening[] = []
  for (const { effect, size } of around(before, after)) {
    const moment = world[effect]
    if (moment) found.push({ moment, size })
  }
  if (page === 'progress') return found
  for (const { effect, size } of onBoard(page, before, after)) {
    const moment = board[effect]
    if (moment) found.push({ moment, size, game: isGame(page) ? page : undefined })
  }
  return found
}

/** Everything that was bought, by whomever. */
export function purchases(before: View, after: View): Purchase[] {
  if (before.offers === after.offers || before.build.edition !== after.build.edition) return []
  const levels = new Map(before.offers.map(({ upgrade, level }) => [upgrade, level]))
  return after.offers.flatMap(({ upgrade, level: to }) => {
    const from = levels.get(upgrade) ?? 0
    return to > from ? [{ upgrade, from, to }] : []
  })
}
