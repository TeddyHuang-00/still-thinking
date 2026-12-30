/** How long a picture takes to fade into the next one, in ms. */
const FADES = 280

/**
 * Pictures that fade into each other. The colours of all of them are added up, and they always
 * make up a whole, so whatever is the same in two pictures doesn't get any lighter in between.
 */
export class Album {
  readonly element = document.createElement('div')
  /** The one that is there to stay */
  #page?: HTMLCanvasElement
  /** One to be used again */
  #spare?: HTMLCanvasElement

  constructor() {
    this.element.className = 'album'
  }

  /** Shows what is on another canvas right now, instead of or after whatever was there. */
  show(from: HTMLCanvasElement, fades: boolean) {
    const before = this.#page
    const next = fades || !before ? (this.#spare ?? document.createElement('canvas')) : before
    if (next === this.#spare) this.#spare = undefined
    next.width = from.width
    next.height = from.height
    next.getContext('2d')!.drawImage(from, 0, 0)
    this.#page = next
    if (!fades || !before) {
      for (const fade of next.getAnimations()) fade.cancel()
      return this.element.replaceChildren(next)
    }
    const timing: KeyframeAnimationOptions = { duration: FADES, easing: 'ease-in-out' }
    // One that has only just come may be on its way out again.
    for (const old of [...this.element.children] as HTMLCanvasElement[]) {
      const { opacity } = getComputedStyle(old)
      for (const fade of old.getAnimations()) fade.cancel()
      const leaves = old.animate([{ opacity }, { opacity: 0 }], { ...timing, fill: 'forwards' })
      leaves.onfinish = () => {
        leaves.cancel()
        old.remove()
        this.#spare = old
      }
    }
    this.element.append(next)
    next.animate([{ opacity: 0 }, { opacity: 1 }], timing)
  }
}
