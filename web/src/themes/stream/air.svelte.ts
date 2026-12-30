import { host } from '../../cast/host.svelte'
import { engine } from '../../engine/client.svelte'

/** Long enough to say something that wasn't meant for anybody, in ms. */
const AWAY = 9000

/** Whether there is a picture. The microphone is always on. */
class Air {
  off = $state(false)
  #timer?: ReturnType<typeof setTimeout>

  cut() {
    this.off = true
    host.hear({ moment: 'offAir' })
    engine.achieve('hotMic')
    this.#timer = setTimeout(() => this.resume(), AWAY)
  }

  /** As if nothing had happened. */
  resume() {
    this.clear()
    host.tell('hello')
  }

  /** Forgets about it, since somebody else has come. */
  clear() {
    clearTimeout(this.#timer)
    this.off = false
  }
}

export const air = new Air()
