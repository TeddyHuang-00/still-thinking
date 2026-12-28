import { isOutdated, renew } from '../renew'

const MINUTE = 60_000
const LOOK_EVERY = 30 * MINUTE
/** Those who would rather go on are asked again after this long. */
const REST = 24 * 60 * MINUTE

/** Finds out about newer versions of the game, for those who never close it. */
class Update {
  /** Whether there is one. */
  ready = $state(false)
  /** Whether the player should be told now. */
  asks = $state(false)
  #next = Date.now() + LOOK_EVERY

  start() {
    // Often and short, because clocks stand still while a computer sleeps.
    setInterval(() => this.#look(), MINUTE)
    document.addEventListener('visibilitychange', () => this.#look())
  }

  async #look() {
    if (document.hidden || Date.now() < this.#next) return
    this.#next = Date.now() + LOOK_EVERY
    // Without a connection there is nothing new to be had either.
    this.ready ||= await isOutdated().catch(() => false)
    this.asks = this.ready
  }

  /** Leaves the player alone for a while. */
  rest(time = REST) {
    this.asks = false
    this.#next = Date.now() + time
  }

  /** Starts the new version. Without a connection, the old one goes on. */
  async load() {
    try {
      await renew()
      location.reload()
    } catch {
      this.rest(LOOK_EVERY)
    }
  }
}

export const update = new Update()
