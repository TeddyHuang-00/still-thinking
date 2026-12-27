import type { ArrowView, Direction } from '../../engine/protocol'

/** Steps to the next column and row. */
const steps: Record<Direction, readonly [number, number]> = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
}

export const turns: Record<Direction, number> = { up: 0, right: 90, down: 180, left: 270 }

export interface Board {
  width: number
  height: number
  arrows: ArrowView[]
}

const place = (cell: number, width: number) => [cell % width, Math.floor(cell / width)] as const

/** Cells between the head of an arrow and the edge that it points to. */
export function toEdge({ cells, heading }: ArrowView, { width, height }: Board): number {
  const [x, y] = place(cells[0]!, width)
  return { up: y, left: x, right: width - 1 - x, down: height - 1 - y }[heading]
}

/** The first arrow in the way of another one, and how many cells are free until there. */
export function obstacle(at: number, board: Board): { arrow: number; free: number } | undefined {
  const { width, arrows } = board
  const arrow = arrows[at]!
  const owners = new Map(
    arrows.flatMap(({ cells, gone }, owner) => (gone ? [] : cells.map((cell) => [cell, owner]))),
  )
  const [across, down] = steps[arrow.heading]
  const edge = toEdge(arrow, board)
  for (let free = 0; free < edge; free++) {
    const owner = owners.get(arrow.cells[0]! + (free + 1) * (across + down * width))
    // One that is tied to it leaves at the same time.
    if (owner !== undefined && owner !== arrow.tied) return { arrow: owner, free }
  }
  return undefined
}

/** The middle of a cell, where each is 1 by 1. */
const middle = (cell: number, width: number) => {
  const [x, y] = place(cell, width)
  return `${x + 0.5} ${y + 0.5}`
}

/** The way of an arrow from its tail to its head, and `beyond` it by some cells. */
export function wayOf({ cells, heading }: ArrowView, width: number, beyond = 0): string {
  const [across, down] = steps[heading]
  const [x, y] = place(cells[0]!, width)
  const points = cells.map((cell) => middle(cell, width)).reverse()
  if (beyond > 0) points.push(`${x + 0.5 + across * beyond} ${y + 0.5 + down * beyond}`)
  return `M${points.join('L')}`
}

/** The arrow whose head is closest in some direction. Those straight ahead come first. */
export function nextTo(from: number, to: Direction, { width, arrows }: Board): number {
  const [across, down] = steps[to]
  const [x, y] = place(arrows[from]!.cells[0]!, width)
  let best = from
  let shortest = Infinity
  arrows.forEach(({ cells, gone }, at) => {
    const [column, row] = place(cells[0]!, width)
    const ahead = (column - x) * across + (row - y) * down
    const aside = Math.abs((column - x) * down) + Math.abs((row - y) * across)
    const far = ahead + 2 * aside
    if (!gone && ahead > 0 && far < shortest) [best, shortest] = [at, far]
  })
  return best
}

/** The arrow that is closest to one that has left, preferably one that carries on the chain. */
export function closest(from: number, { width, arrows }: Board): number {
  const [x, y] = place(arrows[from]!.cells[0]!, width)
  const far = ({ cells, gone, link }: ArrowView) => {
    const [column, row] = place(cells[0]!, width)
    return gone ? Infinity : Math.abs(column - x) + Math.abs(row - y) - (link ? 1000 : 0)
  }
  return arrows.reduce((best, arrow, at) => (far(arrow) < far(arrows[best]!) ? at : best), from)
}
