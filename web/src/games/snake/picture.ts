import type { View } from '../../engine/protocol'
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

/** The square that a step leads to. Walls may be open, so that it is on the other side. */
function beside(at: number, [across, down]: (typeof steps)[string], side: number): number {
  const column = ((at % side) + across + side) % side
  return ((Math.floor(at / side) + down + side) % side) * side + column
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
    const over = step[2]
    keys[at]! |= 1 << over
    keys[beside(at, step, side)]! |= 1 << ((over + 2) % 4)
  }
  return { columns: side, keys }
}

/** The court of the player, in the same characters. */
export function own({ snake }: View): string | undefined {
  if (!snake) return undefined
  const { side, body, food } = snake.board
  const cells = Array<string>(side * side).fill('.')
  for (const { cell } of food) cells[cell] = 'o'
  for (const [at, cell] of body.entries()) {
    const ahead = body[at - 1]
    const leads = ([, step]: [string, (typeof steps)[string]]) => beside(cell, step, side) === ahead
    cells[cell] = ahead === undefined ? 'H' : (Object.entries(steps).find(leads)?.[0] ?? 'v')
  }
  return cells.join('')
}

export const read = (key: number): SnakePart => ({
  ends: key % HEAD,
  head: Boolean(key & HEAD),
  food: Boolean(key & FOOD),
})
