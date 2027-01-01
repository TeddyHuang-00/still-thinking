import { local } from '../preferences'

/** How the player wants large numbers to be written. */
export const notations = ['short', 'names', 'scientific', 'engineering', 'letters'] as const
export type Notation = (typeof notations)[number]

const STORAGE_KEY = 'still-thinking:numbers'

function remembered(): Notation {
  const saved = local.get(STORAGE_KEY) as Notation
  return notations.includes(saved) ? saved : 'short'
}

class Numbers {
  notation = $state<Notation>(remembered())

  choose(notation: Notation) {
    this.notation = notation
    local.set(STORAGE_KEY, notation)
  }
}

export const numbers = new Numbers()
