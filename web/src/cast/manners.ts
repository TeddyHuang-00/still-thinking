import type { Moment } from './moments'
import type { Cue, Face } from './pkg/puppet'

interface Manner {
  /** Whoever is asked answers at once. Of the rest, more important things come first. */
  rank: 0 | 1 | 2 | 3
  /** Made even if there is nothing to be said. */
  face: Face
  /** The gesture that goes with it. */
  cue: Cue
  /** For how many seconds the same is not worth another word. */
  rest: number
}

export const manners: Record<Moment, Manner> = {
  hello: { rank: 3, face: 'smile', cue: 'hello', rest: 0 },
  meet: { rank: 3, face: 'smile', cue: 'hello', rest: 0 },
  back: { rank: 3, face: 'laugh', cue: 'back', rest: 0 },
  poke: { rank: 3, face: 'shy', cue: 'poke', rest: 0 },
  cheer: { rank: 3, face: 'laugh', cue: 'buy', rest: 0 },
  ask: { rank: 3, face: 'calm', cue: 'think', rest: 0 },
  offAir: { rank: 3, face: 'calm', cue: 'think', rest: 0 },
  retrain: { rank: 2, face: 'wow', cue: 'back', rest: 0 },
  arrival: { rank: 2, face: 'wow', cue: 'buy', rest: 0 },
  sticker: { rank: 2, face: 'wow', cue: 'buy', rest: 12 },
  boom: { rank: 2, face: 'sad', cue: 'boom', rest: 20 },
  lose: { rank: 2, face: 'sad', cue: 'boom', rest: 25 },
  record: { rank: 1, face: 'wow', cue: 'win', rest: 40 },
  win: { rank: 1, face: 'laugh', cue: 'win', rest: 45 },
  turbo: { rank: 1, face: 'wow', cue: 'win', rest: 90 },
  buy: { rank: 1, face: 'wow', cue: 'buy', rest: 60 },
  slip: { rank: 0, face: 'pout', cue: 'think', rest: 60 },
  think: { rank: 0, face: 'calm', cue: 'think', rest: 0 },
}

/** Silence after a line, in seconds, before anything that nobody has asked for. */
const PAUSE = 7
/** Seconds between two gestures without a word. Copilots win far more often than that. */
const COMPOSURE = 6

/** How often somebody talks without being asked, as a factor for every pause. */
export const patience = { chatty: 1, usual: 2.5, quiet: 8 }
export type Talk = keyof typeof patience

/** For how many seconds nothing has to happen before a host thinks aloud. */
const LULL = { from: 45, to: 90 }

interface What {
  face: Face
  cue: Cue
  speak: boolean
}

/** Decides when to speak. Times are in seconds. */
export class Manners {
  readonly #last = new Map<Moment, number>()
  #rank = 0
  /** When the last line is over. */
  #until = -Infinity
  #made = -Infinity

  /**
   * What to do about something: to say a line, or only make a face, or nothing at all. Whoever
   * is `asked` for something always has an answer.
   */
  about(moment: Moment, now: number, talk: Talk, asked = false): What | undefined {
    const { face, cue, rest, ...usual } = manners[moment]
    const rank = asked ? 3 : usual.rank
    const factor = patience[talk]
    const speaks = now < this.#until
    const since = now - (this.#last.get(moment) ?? -Infinity)
    const free = speaks ? rank > this.#rank : rank === 2 || now - this.#until >= PAUSE * factor
    if (rank === 3 || (free && since >= rest * factor)) {
      this.#last.set(moment, now)
      this.#rank = rank
      this.#until = this.#made = now
      return { face, cue, speak: true }
    }
    if (speaks || now - this.#made < COMPOSURE * factor) return
    this.#made = now
    return { face, cue, speak: false }
  }

  /** How long the line takes that has just begun. */
  takes(seconds: number) {
    this.#until += seconds
  }

  /** Whether the time has come to think aloud. `random` is from 0 to 1. */
  lull(now: number, talk: Talk, random: number): boolean {
    if (talk === 'quiet') return false
    const wait = LULL.from + (LULL.to - LULL.from) * random
    return now - this.#until > wait * patience[talk]
  }
}

/** Goes through a list in any order, but tells nothing twice before all of it has been told. */
export class Bag<Item> {
  #left: Item[] = []
  #last?: Item

  constructor(
    readonly items: readonly Item[],
    readonly random = Math.random,
  ) {}

  draw(): Item | undefined {
    if (this.#left.length === 0) this.#left = [...this.items]
    const others = this.#left.filter((item) => item !== this.#last)
    const from = others.length > 0 ? others : this.#left
    const item = from[Math.floor(this.random() * from.length)]
    if (item === undefined) return
    this.#left.splice(this.#left.indexOf(item), 1)
    return (this.#last = item)
  }
}
