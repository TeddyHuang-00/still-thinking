import { engine } from '../engine/client.svelte'
import type { Feat } from '../engine/protocol'
import { remembered } from './memory'

const seen = remembered('stamps')
const MANY = 4

/** New stamps, which are announced one after the other. */
class News {
  waiting = $state<Feat[]>([])
  /** Those that the player has found in the album. */
  #seen = $state(seen.all())
  unseen = $derived(engine.feats?.got.filter((feat) => !this.#seen.includes(feat)) ?? [])

  /** Many at once are left for the album. */
  next() {
    this.waiting = this.waiting.length > MANY ? [] : this.waiting.slice(1)
  }

  /** The player doesn't want to read them now. The album still marks them as new. */
  skip() {
    this.waiting = []
  }

  /** The player has opened the album. */
  read() {
    this.waiting = []
    if (this.unseen.length === 0) return
    for (const feat of this.unseen) seen.add(feat)
    this.#seen = seen.all()
  }
}

export const news = new News()

engine.onfeat = (feat) => news.waiting.push(feat)
