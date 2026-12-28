import { untrack } from 'svelte'
import { engine } from '../../engine/client.svelte'
import type { Stock } from '../../engine/protocol'

/** How far back it goes, in seconds. */
export const SPAN = 60

interface Moment {
  at: number
  rates: Stock
}

/** What came in during the last minute. */
class Income {
  moments = $state.raw<Moment[]>([])

  /** Takes notes as long as the page is open. Returns how to stop. */
  watch() {
    const note = () => {
      const { view } = engine
      if (!view || document.hidden) return
      const at = performance.now() / 1000
      this.moments = [
        ...this.moments.filter((moment) => at - moment.at <= SPAN + 1),
        { at, rates: view.rates },
      ]
    }
    // Whoever asks for this shouldn't start over with every note.
    untrack(note)
    const timer = setInterval(note, 1000)
    return () => clearInterval(timer)
  }
}

export const income = new Income()
