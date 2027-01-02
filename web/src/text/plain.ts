import type { Text, Upgrades } from './en'
import type { Album } from './en/album'
import type { Later } from './en/later'
import type { MenuWords } from './en/menu'

/** Anything may be said in another way, and nothing has to be. Lists go by number. */
export type Instead<Part> = Part extends (...values: never[]) => unknown
  ? Part
  : Part extends readonly (infer One)[]
    ? { [at: number]: Instead<One> }
    : Part extends object
      ? { [Key in keyof Part]?: Instead<Part[Key]> }
      : Part extends string
        ? string
        : never

/** A word of the trade, and one that everybody knows. */
export type Word = [trade: RegExp, plain: string]

/** A language without the words of the trade. */
export interface Plain {
  /** Exchanged wherever they come up, but for the menu, which may name files. */
  words: Word[]
  /** What has to be said in another way altogether, for each part of the texts. */
  text: Instead<Text>
  upgrades: Instead<Upgrades>
  later: Instead<Later>
  album: Instead<Album>
  menu: Instead<MenuWords>
}

/** Says something in plain words. Texts that depend on something do so as before. */
export function plainly<Part>(part: Part, words: Word[], instead?: Instead<Part>): Part
export function plainly(part: unknown, words: Word[], instead?: unknown): unknown {
  if (typeof instead === 'string' || typeof instead === 'function') return instead
  if (typeof part === 'string') {
    return words.reduce((said, [trade, plain]) => said.replace(trade, plain), part)
  }
  if (typeof part === 'function') {
    return (...values: unknown[]) => plainly(part(...values), words)
  }
  if (part === null || typeof part !== 'object') return part
  const others = (instead ?? {}) as Record<string, unknown>
  if (Array.isArray(part)) return part.map((one, at) => plainly(one, words, others[at]))
  return Object.fromEntries(
    Object.entries(part).map(([key, one]) => [key, plainly(one, words, others[key])]),
  )
}
