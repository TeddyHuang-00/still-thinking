/** Holding a finger down does something else than a tap. */
const HOLD_MS = 350

export class Hold {
  /** Whether the last touch was one, so that the click that follows doesn't count. */
  done = false
  #timer = 0
  #since = 0
  #act?: () => void

  /** Another touch, or the mouse. */
  reset() {
    this.done = false
    this.#act = undefined
    clearTimeout(this.#timer)
  }

  begin(event: PointerEvent, act: () => void) {
    this.reset()
    this.#since = event.timeStamp
    this.#act = act
    this.#timer = window.setTimeout(() => this.#now(), HOLD_MS)
  }

  /** The finger is up again, or the browser scrolls instead. */
  end = (event: PointerEvent) => {
    const long = event.timeStamp - this.#since >= HOLD_MS
    // A busy page hears of it late, and before the timer that was due.
    if (event.type === 'pointerup' && long) this.#now()
    clearTimeout(this.#timer)
    this.#act = undefined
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
