/** How much there is to draw: a share of all pixels, and frames each second at most. */
export interface Effort {
  pixels: number
  fps: number
}

/**
 * From the best to the least. Fewer pixels can hardly be seen, so they are tried first. If that
 * doesn't help, it wasn't the pixels: some screens only have 30 frames to save power.
 */
const STEPS: Effort[] = [
  { pixels: 1, fps: 60 },
  { pixels: 0.6, fps: 60 },
  { pixels: 1, fps: 30 },
  { pixels: 0.6, fps: 30 },
  { pixels: 0.35, fps: 30 },
]

/** The share of late frames that is too much, and how many frames it takes to be sure. */
const TOO_MANY = 0.4
const SURE_AFTER = 45
/** Seconds until something better gets another chance. It takes longer every time. */
const TRIES_AGAIN = 40

/** Finds out how much a device can do, from how late its frames are. */
export class Pace {
  #step = 0
  #late = 0
  #good = 0
  #patience = TRIES_AGAIN

  get effort(): Effort {
    return STEPS[this.#step]!
  }

  /** Whether the effort changes now that a frame took so many seconds instead of `wanted`. */
  took(seconds: number, wanted: number): boolean {
    const late = seconds > wanted * 1.6 ? 1 : 0
    this.#late += (late - this.#late) / SURE_AFTER
    this.#good += seconds
    if (this.#late > TOO_MANY && this.#step < STEPS.length - 1) {
      this.#patience *= 2
      return this.#go(1)
    }
    if (this.#step > 0 && this.#late < 0.05 && this.#good > this.#patience) return this.#go(-1)
    return false
  }

  #go(steps: 1 | -1): true {
    this.#step += steps
    this.#late = this.#good = 0
    return true
  }
}
