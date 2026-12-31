/** Hooks, written as a line. */
import { engine } from '../engine/client.svelte'
import { games } from '../engine/games'
import type { GameId, Hook, HookEffect, HookEvent } from '../engine/protocol'
import { text } from '../text'
import { later } from '../text/later'
import { shellWords as say } from '../text/shell'
import { fits, happensIn, isFor } from '../ui/hooks'
import { choose, plain } from './choose'
import { folders } from './folders'
import { line, refuse, rows, type Command, type Reply } from './reply'

/** What to type for each event and effect. */
const events: Record<HookEvent, string> = {
  win: 'win',
  clock: 'clock',
  crew: 'agents',
  streak: 'streak',
  surge: 'turbo',
  bought: 'bought',
  back: 'back',
  edition: 'version',
}
const effects: Record<HookEffect, string> = {
  solve: 'solve',
  work: 'rush',
  surge: 'turbo',
  buy: 'buy',
  focus: 'refresh',
  edition: 'train',
}

const EXAMPLE = 'when win arrows then solve hanoi'

const known = <Id extends string>(
  ids: Id[],
  typed: Record<Id, string>,
  names: Record<Id, string>,
) => Object.fromEntries(ids.map((id) => [typed[id], names[id]]))

const knownEvents = () => known(engine.hooks?.events ?? [], events, later.hooks.events)
const knownEffects = () => known(engine.hooks?.effects ?? [], effects, later.hooks.effects)

const openGames = (effect?: HookEffect) =>
  known(
    games.filter((game) => engine.isOpen(game) && (!effect || fits(effect, game))),
    folders,
    text.games,
  )

const back = <Id extends string>(typed: Record<Id, string>, word: string) =>
  (Object.keys(typed) as Id[]).find((id) => typed[id] === word)!

/** Reads `win mines then rush 2048`. */
function read(words: string[]): Hook {
  const left = words.map(plain)
  const next = () => left.shift() ?? refuse(say.needsMore(EXAMPLE))
  const event = back(events, choose(next(), knownEvents()))
  const from = happensIn(event) ? back(folders, choose(next(), openGames())) : 'arrows'
  if (left[0] === 'then') left.shift()
  const effect = back(effects, choose(next(), knownEffects()))
  const to = isFor(effect) ? back(folders, choose(next(), openGames(effect))) : 'arrows'
  if (left.length > 0) refuse(say.surplus('when', left.join(' ')))
  return { event, from: from as GameId, effect, to: to as GameId, on: true }
}

/** What may come after some words of a hook. */
function complete(words: string[]): string[] {
  const left = words.slice(0, -1).map(plain)
  const event = left.shift()
  if (event === undefined) return Object.keys(knownEvents())
  if ((event === events.win || event === events.crew) && left.shift() === undefined) {
    return Object.keys(openGames())
  }
  if (left.shift() === undefined) return ['then']
  const effect = left.shift()
  if (effect === undefined) return Object.keys(knownEffects())
  const id = back(effects, effect)
  return left.length === 0 && id && isFor(id) ? Object.keys(openGames(id)) : []
}

function phrase({ event, from, effect, to }: Hook): string {
  const words = later.hooks
  const start = [words.when, words.events[event], happensIn(event) && text.games[from]]
  const end = [words.then, words.effects[effect], isFor(effect) && text.games[to]]
  return [...start, ...end].filter(Boolean).join(' ')
}

function list(): Reply {
  const hooks = engine.hooks!.hooks
  if (hooks.every(({ hook }) => !hook)) return [line(say.empty, true)]
  return [
    rows(
      hooks.flatMap(({ hook, known, rest }, at) =>
        hook
          ? {
              run: `hook ${at + 1} ${hook.on ? 'off' : 'on'}`,
              name: `${at + 1}`,
              about: phrase(hook),
              note: !hook.on ? say.off : rest > 0 ? later.hooks.rest(rest) : say.on,
              soft: !hook.on || !known,
            }
          : [],
      ),
    ),
  ]
}

const set = (at: number, hook: Hook | null) => engine.act({ hook: { at, hook } })

const isThere = () => Boolean(engine.hooks)

export const hookCommands = (): Command[] => [
  {
    name: 'when',
    takes: EXAMPLE.slice(5),
    about: say.about.when,
    known: isThere,
    follows: 'anything',
    complete,
    run: (words) => {
      if (!engine.hooks) return refuse(say.notYet)
      const hook = read(words)
      const all = engine.hooks.hooks
      // The one that it takes something from makes room for it.
      const places = [
        all.findIndex((other) => other.hook?.event === hook.event),
        all.findIndex((other) => other.hook?.effect === hook.effect),
        all.findIndex((other) => !other.hook),
      ]
      set(places.find((at) => at >= 0) ?? refuse(say.full), hook)
      return phrase(hook)
    },
  },
  {
    name: 'hooks',
    also: ['hook'],
    takes: '1 off',
    about: say.about.hooks,
    known: isThere,
    follows: 2,
    complete: (words) =>
      words.length < 2
        ? engine.hooks!.hooks.flatMap(({ hook }, at) => (hook ? [`${at + 1}`] : []))
        : ['on', 'off', 'remove'],
    run: ([number, what]) => {
      if (!engine.hooks) return refuse(say.notYet)
      if (number === undefined) return list()
      const at = Number(number) - 1
      const hook = engine.hooks.hooks[at]?.hook
      if (!hook) return refuse(say.nothingThere)
      const word = choose(what ?? (hook.on ? 'off' : 'on'), { on: '', off: '', remove: '' })
      set(at, word === 'remove' ? null : { ...hook, on: word === 'on' })
      return word === 'remove' ? undefined : say[word]
    },
  },
]
