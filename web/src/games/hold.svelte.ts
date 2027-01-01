import { on } from 'svelte/events'

/** A long press has a different action from a tap. */
const HOLD_MS = 350

export class Hold {
  /** Whether the last touch was one, so that the click that follows doesn't count. */
  done = false
  #timer = 0
  #since = 0
  #act?: () => void

  constructor(board: () => number, stopDrag?: () => void) {
    // A board's view is updated even on idle ticks. Only its number matters.
    const number = $derived(board())
    const cancel = () => {
      if (this.#act) this.done = true // Some browsers send a click after release.
      this.#clear()
      stopDrag?.()
    }
    $effect.pre(() => {
      void number
      const off = on(window, 'blur', cancel)
      return () => {
        off()
        cancel()
      }
    })
  }

  /** Another touch, or the mouse. */
  reset() {
    this.done = false
    this.#clear()
  }

  #clear() {
    this.#act = undefined
    clearTimeout(this.#timer)
  }

  begin(event: PointerEvent, act: () => void) {
    this.#since = event.timeStamp
    this.#act = act
    this.#timer = window.setTimeout(() => this.#now(), HOLD_MS)
  }

  /** The finger is up again, or the browser scrolls instead. */
  end = (event: PointerEvent) => {
    if (!event.isPrimary) return
    const long = event.timeStamp - this.#since >= HOLD_MS
    // A busy page hears of it late, and before the timer that was due.
    if (event.type === 'pointerup' && long) this.#now()
    if (event.type === 'pointercancel') this.done = true
    this.#clear()
  }

  #now() {
    const act = this.#act
    if (!act) return
    this.#act = undefined
    this.done = true
    navigator.vibrate?.(12)
    act()
  }
}
