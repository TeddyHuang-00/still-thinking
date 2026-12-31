import { faces } from '../../cast/faces'
import type { Face } from '../../cast/pkg/puppet'

/** Everything else than faces that fits into a line: the sign of the host, and things of the games */
const signs = ['sign', 'mine', 'flag'] as const
export type Sign = (typeof signs)[number]
export type Emote = Face | Sign

const EMOTE = /:([a-z]+):/

const all: readonly string[] = [...faces, ...signs]
const isEmote = (name: string): name is Emote => all.includes(name)
export const isSign = (name: Emote): name is Sign => (signs as readonly string[]).includes(name)

/** What a message is made of: words, and small pictures where it says `:laugh:`. */
export const partsOf = (words: string): ({ emote: Emote } | string)[] =>
  words
    .split(EMOTE)
    .map((part, at) => (at % 2 === 0 ? part : isEmote(part) ? { emote: part } : `:${part}:`))
    .filter((part) => part !== '')

/** Whether there is nothing else in a message, so that they can be larger. */
export const onlyEmotes = (words: string) =>
  partsOf(words).every((part) => typeof part !== 'string')
