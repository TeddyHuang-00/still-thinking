import { engine } from '../engine/client.svelte'
import type { View } from '../engine/protocol'
import type { Language } from '../text/speech.svelte'
import type { PageId } from '../ui/Nav.svelte'
import { actor } from './actor.svelte'
import type { HostId } from './hosts'
import { linesOf, type Line } from './lines'
import { Bag, Manners, type Talk } from './manners'
import { happenings, type Happening, type Moment } from './moments'
import type { Cue, Face } from './pkg/puppet'

/** How often to see whether it has been quiet for long enough, in ms. */
const LISTEN_EVERY = 3000

const seconds = () => performance.now() / 1000

/** Whoever is there: hears what happens, and has something to say about it. */
class Host {
  talk: Talk = 'usual'
  /** Whether a question stands, so that nothing else is said until there is an answer. */
  waits = false
  /** Others who hear the same, such as an audience. */
  readonly onmoment = new Set<(what: Happening) => void>()
  #manners = new Manners()
  #bags = new Map<Moment, Bag<Line>>()
  #wanted?: string
  /** What to begin with instead, once somebody is there. */
  #first?: Moment

  /** Hands over to somebody, or to the same one in another language. */
  async take(id: HostId, language: Language, opening: Moment = 'hello') {
    const wish = (this.#wanted = `${id} ${language}`)
    const [lines] = await Promise.all([linesOf(id, language), actor.enter(id)])
    if (wish !== this.#wanted) return
    this.#bags = new Map(
      Object.entries(lines).map(([moment, items]) => [moment as Moment, new Bag(items)]),
    )
    const first = this.#first ?? opening
    this.#first = undefined
    this.tell(first)
  }

  /** Something happens in front of everybody. */
  hear(what: Happening) {
    this.tell(what.moment)
    for (const tell of this.onmoment) tell(what)
  }

  /** Says something that isn't about the game. */
  say(face: Face, words: string, cue: Cue = 'think') {
    this.#manners.about('ask', seconds(), this.talk)
    this.#manners.takes(actor.act(face, cue, words))
  }

  /** Answers somebody who isn't the player, unless there is something better to do. Whether it did. */
  answer(words: string, cue?: Cue): boolean {
    if (this.#bags.size === 0 || this.waits || actor.speaks || this.talk === 'quiet') return false
    this.say('smile', words, cue)
    return true
  }

  /** Asks something, and `waits` for an answer from then on. */
  asks(words: string) {
    this.say('calm', words)
    this.waits = true
  }

  /** Says another line, unless there is one to be ended first. Whether it did. */
  next(): boolean {
    const more = !actor.speaks
    if (more) this.tell('think', true)
    else actor.finish()
    return more
  }

  /** Hears of something, and may say a word about it. If `asked` to, always. */
  tell(moment: Moment, asked = false) {
    if (this.#bags.size === 0) {
      if (moment === 'back') this.#first = moment
      return
    }
    const what = this.#manners.about(moment, seconds(), this.talk, asked)
    if (!what) return
    // Whoever waits for an answer has no eyes for the game.
    if (this.waits && moment !== 'poke') return
    const line = what.speak && !this.waits ? this.#bags.get(moment)?.draw() : undefined
    if (!line) return void actor.act(what.face, what.cue)
    const [face, words] = line
    this.#manners.takes(actor.act(face, what.cue, words))
  }

  /** Listens to the game until the end of an effect. */
  listen(page: () => PageId) {
    const hear = (before: View, after: View) => {
      if (document.hidden) return
      for (const what of happenings(before, after, page())) this.hear(what)
    }
    const muse = () => {
      if (document.hidden || document.querySelector('dialog[open]:not(.theatre)')) return
      if (this.#manners.lull(seconds(), this.talk, Math.random())) this.tell('think')
    }
    engine.onchange.add(hear)
    const timer = setInterval(muse, LISTEN_EVERY)
    return () => {
      engine.onchange.delete(hear)
      clearInterval(timer)
      this.#bags.clear()
      this.#wanted = undefined
      this.#first = undefined
    }
  }
}

export const host = new Host()
