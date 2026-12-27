import { shellWords as say } from '../text/shell'
import { refuse } from './reply'

/** Compares words as a person would. */
export const plain = (word: string) => word.toLowerCase().replaceAll('’', "'").trim()

/**
 * Finds what is meant among some things with a name in the player's language. The start
 * of a name is enough if nothing else starts like that.
 */
export function find<Id extends string>(
  word: string,
  options: Partial<Record<Id, string>>,
): Id | undefined {
  const wanted = plain(word)
  const all = (Object.entries(options) as [Id, string][]).map(([id, name]) => ({
    id,
    names: [plain(id), plain(name)],
  }))
  const exact = all.find(({ names }) => names.includes(wanted))
  if (exact) return exact.id
  const close = all.filter(({ names }) => names.some((name) => name.startsWith(wanted)))
  return wanted !== '' && close.length === 1 ? close[0]!.id : undefined
}

/** The same, for when there is no going on without. */
export const choose = <Id extends string>(word: string, options: Partial<Record<Id, string>>): Id =>
  find(word, options) ?? refuse(say.oneOf(Object.keys(options)))
