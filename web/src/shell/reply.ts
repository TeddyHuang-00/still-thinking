/** What a command has to say. */

/** One line of a list. A tap on it types or runs `run`. */
export interface Row {
  /** What to type. */
  run: string
  /** Stands for it in the list, if it isn't the same. */
  name?: string
  about: string
  /** At the end of the line, such as a price. */
  note?: string
  /** Less important than the others, or out of reach. */
  soft?: boolean
}

export type Piece =
  | { is: 'text'; text: string; soft?: boolean }
  | { is: 'rows'; rows: Row[] }
  /** Drawn with characters, so its lines must not break. */
  | { is: 'art'; text: string }

/** Something to be sure about. */
export interface Question {
  ask: string
  yes: () => Reply
  no?: () => Reply
}

/** Commands that went well may be silent. */
export type Reply = string | Piece[] | Question | void

/** Why a command did nothing, in the player's language. */
export class Refusal extends Error {}

export function refuse(why: string): never {
  throw new Refusal(why)
}

export const rows = (list: Row[]): Piece => ({ is: 'rows', rows: list })
export const line = (text: string, soft = false): Piece => ({ is: 'text', text, soft })
export const art = (text: string): Piece => ({ is: 'art', text })

export interface Command {
  name: string
  /** Other names, which help doesn't mention. */
  also?: string[]
  /** What may follow, for help. */
  takes?: string
  /** What it does. Commands without this are secrets. */
  about?: string
  /** Whether it is of any use yet. */
  known?: () => boolean
  /** What may come next, given the words after the name. The last may be unfinished. */
  complete?: (words: string[]) => string[]
  run: (words: string[], name: string) => Reply
}
