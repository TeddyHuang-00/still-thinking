import type { Picture, SnakePart } from '../../ui/miniature'

const HEAD = 16
const FOOD = 32

/** Where the next part lies, for each part of a body: how far on, and over which side. */
const steps: Record<string, [across: number, down: number, side: number]> = {
  '^': [0, -1, 0],
  '>': [1, 0, 1],
  v: [0, 1, 2],
  '<': [-1, 0, 3],
}

/** Draws a bot's court. See `Court::picture` in the engine for the characters. */
export function picture(cells: string): Picture {
  const side = Math.sqrt(cells.length)
  const keys = Array.from(cells, (character) =>
    character === 'H' ? HEAD : character === 'o' ? FOOD : 0,
  )
  for (let at = 0; at < cells.length; at++) {
    const step = steps[cells[at]!]
    if (!step) continue
    const [across, down, over] = step
    keys[at]! |= 1 << over
    // Walls may be open, so that the next part is on the other side.
    const column = ((at % side) + across + side) % side
    const row = (Math.floor(at / side) + down + side) % side
    keys[row * side + column]! |= 1 << ((over + 2) % 4)
  }
  return { columns: side, keys }
}

export const read = (key: number): SnakePart => ({
  ends: key % HEAD,
  head: Boolean(key & HEAD),
  food: Boolean(key & FOOD),
})
