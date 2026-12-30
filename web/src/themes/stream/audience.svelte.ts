import { host } from '../../cast/host.svelte'
import { purchases, type Happening, type Purchase } from '../../cast/moments'
import { patience } from '../../cast/manners'
import type { Face } from '../../cast/pkg/puppet'
import { engine } from '../../engine/client.svelte'
import type { GameId, View } from '../../engine/protocol'
import { studio } from '../../text/studio'
import type { PageId } from '../../ui/Nav.svelte'

interface Words {
  id: number
  /** One of the bots, or nobody if it is the player. */
  who: number
  face: Face
  words: string
}

export type Message = Words | (Purchase & { id: number })

/** More of them don't fit into the window. */
const KEPT = 16
/** Between two conversations that nobody has asked for, in ms, and between their messages. */
const APART = { from: 7000, to: 15_000 }
const REPLY = { from: 1300, to: 2600 }
/** At most one shout in so many ms. Copilots win far more often than that. */
const HOARSE = 5000
/** The same for what the player does, who shall see that somebody noticed. */
const PROMPT = 1200
/** Many things can be bought at once. */
const GIFTS = 3

const between = ({ from, to }: { from: number; to: number }) => from + (to - from) * Math.random()
const pick = <Item>(from: readonly Item[]) => from[Math.floor(from.length * Math.random())]

const moods: Face[] = ['smile', 'calm', 'serious', 'laugh', 'pout', 'shy']
const feelings: Partial<Record<Happening['moment'], Face>> = {
  win: 'laugh',
  boom: 'sad',
  lose: 'sad',
  record: 'wow',
  slip: 'serious',
  arrival: 'wow',
  sticker: 'wow',
  turbo: 'wow',
  cheer: 'laugh',
  poke: 'pout',
  offAir: 'wow',
}

/** All who watch, and what they write. It outlives the window, but not a visit. */
class Audience {
  messages = $state.raw<Message[]>([])
  #id = 0
  #page: PageId = 'mines'
  #shouted = -Infinity
  #last?: string[]
  #timer?: ReturnType<typeof setTimeout>

  #add(message: Omit<Words, 'id'> | Purchase) {
    this.messages = [...this.messages.slice(1 - KEPT), { ...message, id: this.#id++ }]
  }

  #say(words: string, who = this.#anybody(), face = pick(moods)!) {
    this.#add({ who, face, words })
  }

  /** Of those who are here, but for one. */
  #anybody(but?: number): number {
    const who = 2 + Math.floor(Math.random() * 38)
    return who === but ? this.#anybody(but) : who
  }

  #give(gift: Purchase) {
    const last = this.messages.at(-1)
    // The same again only counts up.
    if (last && 'upgrade' in last && last.upgrade === gift.upgrade) {
      this.messages = [...this.messages.slice(0, -1), { ...last, to: gift.to }]
    } else {
      this.#add(gift)
    }
  }

  /** Listens until the end of an effect. */
  listen(page: () => PageId) {
    const bought = (before: View, after: View) => {
      if (!document.hidden)
        purchases(before, after)
          .slice(0, GIFTS)
          .forEach((it) => this.#give(it))
    }
    const shout = ({ moment }: Happening) => {
      const now = performance.now()
      const words = pick(studio.shouts[moment] ?? [])
      const asked = ['poke', 'cheer', 'offAir'].includes(moment)
      const rest = asked ? PROMPT : HOARSE * patience[host.talk]
      if (!words || now - this.#shouted < rest) return
      this.#shouted = now
      this.#say(words, undefined, feelings[moment])
    }
    const talk = () => {
      this.#page = page()
      this.#timer = setTimeout(talk, this.#converse())
    }
    // They have been here for a while.
    if (this.messages.length === 0) {
      this.#say(pick(studio.shouts.hello!)!)
      const [one, other] = [this.#anybody(), this.#anybody()]
      for (const [at, words] of pick(studio.chatter)!.entries())
        this.#say(words, at % 2 ? other : one)
    }
    engine.onchange.add(bought)
    host.onmoment.add(shout)
    this.#timer = setTimeout(talk, between(APART))
    return () => {
      engine.onchange.delete(bought)
      host.onmoment.delete(shout)
      clearTimeout(this.#timer)
    }
  }

  /** Lets a few of them talk to each other. Returns how long to wait for the next ones. */
  #converse(): number {
    const pause = between(APART) * patience[host.talk]
    if (document.hidden) return pause
    const here = this.#page === 'progress' ? [] : studio.boards[this.#page as GameId]
    const from = here.length > 0 && Math.random() < 0.55 ? here : studio.chatter
    const exchange = pick(from.filter((one) => one !== this.#last))!
    this.#last = exchange
    const one = this.#anybody()
    const other = this.#anybody(one)
    let wait = 0
    for (const [at, words] of exchange.entries()) {
      setTimeout(() => this.#say(words, at % 2 ? other : one), wait)
      wait += between(REPLY)
    }
    return wait + pause
  }
}

export const audience = new Audience()
