/** What may follow a command, and what it has no use for. */
import { shellWords as say } from '../text/shell'
import { choose, plain } from './choose'
import { refuse, type Command, type Reply } from './reply'

const isFlag = (word: string) => /^-[a-z]+$/i.test(word)

/** Has a command carried out with what follows its name, unless it has no use for some of that. */
export function obey(command: Command, words: string[], name: string): Reply {
  const { follows = 0, flags = '' } = command
  if (follows === 'anything') return command.run(words, name, '')
  const letters = (word: string) => [...plain(word).slice(1)]
  const given = words.filter(isFlag)
  const strange = given.find((word) => letters(word).some((letter) => !flags.includes(letter)))
  if (strange) refuse(say.surplus(name, strange))
  const rest = words.filter((word) => !isFlag(word))
  const known = given.flatMap(letters).join('')
  if (follows === 'name') return command.run(rest.length > 0 ? [rest.join(' ')] : [], name, known)
  if (rest.length > follows) refuse(say.surplus(name, rest.slice(follows).join(' ')))
  return command.run(rest, name, known)
}

/** Whether another word would be of any use to a command. The last may be unfinished. */
export function hasUse({ follows = 0 }: Command, words: string[]): boolean {
  const many = follows === 'name' ? 1 : follows
  return many === 'anything' || words.filter((word) => !isFlag(word)).length <= many
}

/** Which way a switch goes: the other way round, if nobody says. */
export const turned = (word: string | undefined, on: boolean) =>
  word === undefined ? !on : choose(word, { on: say.on, off: say.off }) === 'on'
