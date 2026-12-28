import { remembered } from '../../ui/memory'

const kept = remembered('folded')

/** Which panes the player has folded away. */
class Views {
  #folded = $state.raw(kept.all())

  isOpen(view: string): boolean {
    return !this.#folded.includes(view)
  }

  toggle(view: string) {
    this.#folded = this.isOpen(view)
      ? [...this.#folded, view]
      : this.#folded.filter((other) => other !== view)
    kept.set(this.#folded)
  }
}

export const views = new Views()
