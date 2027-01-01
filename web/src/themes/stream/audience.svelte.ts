import { host } from '../../cast/host.svelte'
import { Bag, type Talk } from '../../cast/manners'
import { purchases, type Happening, type Moment, type Purchase } from '../../cast/moments'
import type { Face } from '../../cast/pkg/puppet'
import { engine } from '../../engine/client.svelte'
import { games, type PageId } from '../../engine/games'
import type { View } from '../../engine/protocol'
import type { Exchange, Line, Rank, Scene } from '../../text/en/studio'
import { count, duration } from '../../text/format'
import { studio } from '../../text/studio'
import { itsName } from '../hosted/chosen'
import { Poll } from './poll.svelte'

interface Said {
  id: number
  /** The number of a bot, or one of the two below. */
  who: number
  rank?: Rank
  face: Face
  words: string
  /** How often in a row */
  times?: number
}

/** What the page itself says, and not somebody. */
interface Notice {
  id: number
  notice: string
}

export type Message = Said | Notice | (Purchase & { id: number })

export const PLAYER = 0
/** The only one that admits what it is. */
export const HELPER = 1
/** Keeps order. */
const MODERATOR = 2
/** The others who are always here have the numbers up to this one. */
const LAST_REGULAR = 39

const regulars = Array.from(
  { length: LAST_REGULAR - MODERATOR },
  (_, index) => MODERATOR + 1 + index,
)

/** More of them don't fit into the window. */
const KEPT = 24
/** How much longer all pauses are if the host talks less. */
const calm: Record<Talk, number> = { chatty: 0.8, usual: 1.2, quiet: 6 }

/** All times are in ms. Between two conversations that nobody has asked for */
const APART = { from: 4000, to: 9000 }
/** Between the messages of one, and what every letter adds to that */
const REPLY = { from: 900, to: 1900 }
const LETTER = 35
/** Between those who all want to say the same */
const RUSH = { from: 130, to: 420 }
/** At most one shout in so many ms. Copilots win far more often than that. */
const HOARSE = 5000
/** The same for what the player does, who shall see that somebody noticed. */
const PROMPT = 1200
/** Nobody can be excited all the time, unless it is about something rare. */
const EXCITED = 30_000
/** Between two polls */
const POLLS = { from: 200_000, to: 420_000 }
/** Many things can be bought at once. */
const GIFTS = 3

/** How often somebody new comes in, and somebody has a word to say who wasn't asked. */
const NEWCOMER = 0.14
const ASIDE = 0.22

type Span = { from: number; to: number }
const between = ({ from, to }: Span) => from + (to - from) * Math.random()
const pick = <Item>(from: readonly Item[]) => from[Math.floor(from.length * Math.random())]
const chance = (of: number) => Math.random() < of

const moods: Face[] = ['smile', 'calm', 'serious', 'laugh', 'pout', 'shy']

/** How a crowd feels about something, how many of them say so at most, and whether it is rare. */
const crowds: Partial<Record<Moment, { face: Face; size: number; rare?: boolean }>> = {
  win: { face: 'laugh', size: 4 },
  boom: { face: 'sad', size: 5 },
  lose: { face: 'sad', size: 4 },
  slip: { face: 'serious', size: 2 },
  record: { face: 'wow', size: 6, rare: true },
  arrival: { face: 'wow', size: 7, rare: true },
  sticker: { face: 'wow', size: 5, rare: true },
  turbo: { face: 'wow', size: 6 },
  retrain: { face: 'smile', size: 7, rare: true },
  cheer: { face: 'laugh', size: 3, rare: true },
  poke: { face: 'pout', size: 2, rare: true },
  ask: { face: 'serious', size: 3, rare: true },
  offAir: { face: 'wow', size: 4, rare: true },
  hello: { face: 'smile', size: 4, rare: true },
  back: { face: 'laugh', size: 6, rare: true },
}
/** Whatever the player does to the host */
const asked: Moment[] = ['poke', 'cheer', 'ask', 'offAir']

/** What everybody goes by who looks like the host. */
export const nameOf = (who: number) => `${itsName()}_${String(who).padStart(2, '0')}`

/** The player watches, too. */
export const viewers = () =>
  games.reduce((sum, game) => sum + (engine.crews?.boards[game].length ?? 0), 1)

/** Who takes part in a conversation. */
type Cast = Record<'one' | 'other' | 'third', number>

/** All who watch, and what they write. It outlives the window, but not a visit. */
class Audience {
  messages = $state.raw<Message[]>([])
  readonly poll = new Poll()
  #id = 0
  #page: () => PageId = () => 'progress'
  #whose?: string
  #opening?: Exchange
  #began = performance.now()
  #newest = LAST_REGULAR
  #shouted = -Infinity
  #excited = -Infinity
  #timers = new Set<ReturnType<typeof setTimeout>>()
  #bags = new WeakMap<object, Bag<unknown>>()
  #stop?: () => void

  /** Whom to show beside a name. */
  rankOf(who: number): Rank | undefined {
    if (who === PLAYER) return
    if (who === HELPER) return 'bot'
    if (who === MODERATOR) return 'mod'
    // Some have been here for longer than others.
    if (who > LAST_REGULAR) return 'fresh'
    return who % 4 === 3 ? 'member' : undefined
  }

  #add(message: Omit<Said, 'id'> | Omit<Notice, 'id'> | Purchase) {
    this.messages = [...this.messages.slice(1 - KEPT), { ...message, id: this.#id++ }]
  }

  #replace(last: Message) {
    this.messages = [...this.messages.slice(0, -1), last]
  }

  #say(words: string, who = this.#anybody(), face = pick(moods)!) {
    this.#add({ who, rank: this.rankOf(who), face, words })
  }

  #later(wait: number, what: () => void) {
    const timer = setTimeout(() => {
      this.#timers.delete(timer)
      what()
    }, wait)
    this.#timers.add(timer)
  }

  /** Goes through a list without telling anything twice. */
  #draw<Item>(from: readonly Item[]): Item | undefined {
    const bag = this.#bags.get(from) ?? new Bag<unknown>(from)
    this.#bags.set(from, bag)
    return bag.draw() as Item | undefined
  }

  /** One of the regulars, but for some. */
  #anybody(...but: number[]): number {
    return pick(regulars.filter((who) => !but.includes(who)))!
  }

  /** Somebody who still has something to ask, like how to get a star */
  #asker(): number {
    return pick(regulars.filter((who) => !this.rankOf(who)))!
  }

  #give(gift: Purchase) {
    const last = this.messages.at(-1)
    // The same again only counts up.
    if (last && 'upgrade' in last && last.upgrade === gift.upgrade)
      this.#replace({ ...last, to: gift.to })
    else this.#add(gift)
  }

  /** The player does something to the host, and everybody can read it. */
  write(moment: Moment, words: string) {
    const last = this.messages.at(-1)
    if (last && 'who' in last && last.who === PLAYER && last.words === words)
      this.#replace({ ...last, times: (last.times ?? 1) + 1 })
    else this.#say(words, PLAYER, 'smile')
    host.hear({ moment })
  }

  /** Several want to say the same at once, and nobody spells it like the others. */
  #rush(ways: readonly string[], size: number, excluded: number[], face?: Face) {
    let wait = 0
    for (let left = size; left > 0; left--) {
      const who = this.#anybody(...excluded)
      excluded.push(who)
      wait += between(RUSH)
      const words = this.#draw(ways)!
      this.#later(wait, () => this.#say(words, who, face))
    }
    return wait
  }

  #shout({ moment }: Happening) {
    const now = performance.now()
    const crowd = crowds[moment]
    const often = calm[host.talk]
    const rest = asked.includes(moment) ? PROMPT : HOARSE * often
    if (!crowd || now - this.#shouted < rest) return
    const words = this.#draw(studio.shouts[moment] ?? [])
    if (!words) return
    const who = this.#anybody()
    this.#shouted = now
    this.#say(words, who, crowd.face)
    if (!crowd.rare && now - this.#excited < EXCITED * often) return
    this.#excited = now
    const ways = this.#draw(studio.echoes[moment] ?? [])
    const most = host.talk === 'quiet' ? 1 : crowd.size
    if (ways) this.#rush(ways, 1 + Math.floor(most * Math.random()), [who], crowd.face)
  }

  /** What is true right now, for those who mention it. */
  #scene({ one, other, third }: Cast): Scene {
    const boards = engine.view?.solved.reduce((sum, some) => sum + some, 0) ?? 0
    return {
      one: nameOf(one),
      other: nameOf(other),
      third: nameOf(third),
      host: itsName(),
      boards: count(boards),
      uptime: duration((performance.now() - this.#began) / 1000),
      viewers: count(viewers()),
    }
  }

  /** Lets them say one line after another. Somebody else may have a word to say in between. */
  #play(
    [line, ...rest]: Exchange,
    cast: Cast,
    done: () => void,
    next: keyof Cast = 'one',
    answerTo?: number,
  ) {
    if (line === undefined) return done()
    const [voice, text, cue] = isTagged(line) ? line : ([next, line] as const)
    const words = typeof text === 'function' ? text(this.#scene(cast)) : text
    let wait = between(REPLY) + lengthOf(rest[0]) * LETTER
    let who: number | undefined
    if (voice === 'notice') this.#add({ notice: words })
    else if (voice === 'crowd')
      wait += this.#rush([words], 3 + Math.floor(3 * Math.random()), Object.values(cast))
    else if (voice === 'host') {
      // Without an answer, the others have nothing more to say, either.
      if (!host.answer(words, cue)) return done()
    } else if (voice === 'mod' || voice === 'bot') {
      this.#say(words, voice === 'mod' ? MODERATOR : HELPER, 'serious')
    } else {
      who = cast[voice]
      const to = answerTo !== undefined && answerTo !== who ? `@${nameOf(answerTo)} ` : ''
      // Give a viewer the floor again after an interruption from the host,
      // a moderator or the crowd. Otherwise the two regulars take turns.
      if (voice === 'third') next = 'one'
      else if (rest[0] && isTagged(rest[0])) next = voice
      else next = voice === 'one' ? 'other' : 'one'
      this.#say(to + words, who)
    }
    const aside = rest.length > 0 && answerTo === undefined && who !== undefined && chance(ASIDE)
    if (aside) {
      const other = this.#anybody(...Object.values(cast))
      this.#later(wait / 2, () => this.#say(this.#draw(studio.asides)!, other))
    }
    this.#later(wait, () => this.#play(rest, cast, done, next, aside ? who : undefined))
  }

  /** Lets a few of them talk to each other, and others after a while. */
  #converse() {
    const again = () =>
      this.#later(between(APART) * calm[host.talk], () => {
        this.#converse()
      })
    if (document.hidden) return again()
    const page = this.#page()
    const here = page === 'progress' ? [] : studio.boards[page]
    const newcomer = chance(NEWCOMER)
    const from = newcomer ? studio.arrivals : chance(0.5) && here.length > 0 ? here : studio.chatter
    const one = newcomer ? ++this.#newest : this.#asker()
    const other = this.#anybody(one)
    if (newcomer) this.#add({ notice: studio.joined(nameOf(one)) })
    let lines = this.#draw(from)!
    if (from === studio.chatter) {
      if (lines === this.#opening && from.length > 1) lines = this.#draw(from)!
      this.#opening = undefined
    }
    this.#play(lines, { one, other, third: this.#anybody(one, other) }, again)
  }

  /** Asks everybody for their opinion now and then, which changes nothing. */
  #vote() {
    this.#later(between(POLLS) * calm[host.talk], () => {
      const poll = this.#draw(studio.polls)
      if (document.hidden || !poll) return this.#vote()
      this.poll.open(poll, (winner) => {
        this.#later(700, () => this.#say(poll.after[winner]!))
        this.#vote()
      })
    })
  }

  /**
   * Listens until the end of an effect. Another host has another audience. The window that is
   * leaving may still be there for a moment when the next one comes, so only the last one counts.
   */
  listen(page: () => PageId, whose: string) {
    this.#stop?.()
    const bought = (before: View, after: View) => {
      if (!document.hidden)
        purchases(before, after)
          .slice(0, GIFTS)
          .forEach((it) => this.#give(it))
    }
    const shout = (what: Happening) => this.#shout(what)
    if (whose !== this.#whose) {
      this.#whose = whose
      this.#newest = LAST_REGULAR
      this.messages = []
      // They have been here for a while.
      this.#say(this.#draw(studio.shouts.hello!)!)
      const one = this.#anybody()
      const other = this.#anybody(one)
      const simple = studio.chatter.filter((lines): lines is string[] =>
        lines.every((it) => typeof it === 'string'),
      )
      const opening = pick(simple) ?? []
      this.#opening = opening
      for (const [at, words] of opening.entries()) this.#say(words, at % 2 ? other : one)
    }
    this.#page = page
    engine.onchange.add(bought)
    host.onmoment.add(shout)
    this.#later(between(APART), () => this.#converse())
    this.#vote()
    const stop = () => {
      if (this.#stop !== stop) return
      this.#stop = undefined
      engine.onchange.delete(bought)
      host.onmoment.delete(shout)
      for (const timer of this.#timers) clearTimeout(timer)
      this.#timers.clear()
      this.poll.close()
    }
    this.#stop = stop
    return stop
  }
}

const isTagged = (line: Line): line is Exclude<Line, string | ((scene: Scene) => string)> =>
  Array.isArray(line)

/** How much somebody has to type. */
function lengthOf(line?: Line): number {
  const text = line && isTagged(line) ? line[1] : line
  return typeof text === 'string' ? Math.min(text.length, 40) : 20
}

export const audience = new Audience()
