import { engine } from '../engine/client.svelte'
import { isOutdated, renew } from '../renew'

const MINUTE = 60_000
const LOOK_EVERY = 30 * MINUTE
/** Those who would rather go on are asked again after this long. */
const REST = 24 * 60 * MINUTE

/** Finds out about newer versions of the game, for those who never close it. */
class Update {
  #found = $state(false)
  #remind = $state(false)
  // The invitation promises to keep progress. Hide it as soon as a write fails.
  ready = $derived(this.#found && engine.saving)
  asks = $derived(this.ready && this.#remind)
  #next = Date.now() + LOOK_EVERY

  start() {
    // Often and short, because clocks stand still while a computer sleeps.
    setInterval(() => this.#look(), MINUTE)
    document.addEventListener('visibilitychange', () => this.#look())
  }

  async #look() {
    if (!engine.saving || document.hidden || Date.now() < this.#next) return
    this.#next = Date.now() + LOOK_EVERY
    // Without a connection there is nothing new to be had either.
    this.#found ||= await isOutdated().catch(() => false)
    this.#remind = this.#found
  }

  /** Leaves the player alone for a while. */
  rest(time = REST) {
    this.#remind = false
    this.#next = Date.now() + time
  }

  /** Starts the new version. Without a connection, the old one goes on. */
  async load() {
    try {
      await renew('manual')
    } catch {
      this.rest(LOOK_EVERY)
    }
  }
}

export const update = new Update()
