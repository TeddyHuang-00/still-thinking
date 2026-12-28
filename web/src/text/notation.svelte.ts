/** How the player wants large numbers to be written. */
export const notations = ['short', 'names', 'scientific', 'engineering', 'letters'] as const
export type Notation = (typeof notations)[number]

const STORAGE_KEY = 'still-thinking:numbers'

function remembered(): Notation {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Notation
    return notations.includes(saved) ? saved : 'short'
  } catch {
    // There is no browser, or it refuses.
    return 'short'
  }
}

class Numbers {
  notation = $state<Notation>(remembered())

  choose(notation: Notation) {
    this.notation = notation
    try {
      localStorage.setItem(STORAGE_KEY, notation)
    } catch {
      // The browser refuses to store anything.
    }
  }
}

export const numbers = new Numbers()
