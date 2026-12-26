import type { Direction } from '../../engine/protocol'

/** The size of a cell in the drawing. */
export const CELL = 10

export interface Point {
  x: number
  y: number
}

export const middle = (cell: number, side: number): Point => ({
  x: ((cell % side) + 0.5) * CELL,
  y: (Math.floor(cell / side) + 0.5) * CELL,
})

/** One step between two neighbours. They may touch across an open wall. */
function step(from: Point, to: Point): Point {
  const one = (distance: number) =>
    Math.abs(distance) > 1.5 * CELL ? -Math.sign(distance) * CELL : distance
  return { x: one(to.x - from.x), y: one(to.y - from.y) }
}

const along = (from: Point, by: Point, share: number): Point => ({
  x: from.x + by.x * share,
  y: from.y + by.y * share,
})

const crosses = (from: Point, by: Point, to: Point) =>
  from.x + by.x !== to.x || from.y + by.y !== to.y

const text = ({ x, y }: Point) => `${+x.toFixed(2)} ${+y.toFixed(2)}`

/**
 * Where something is that has gone a share of the way from one cell to the next.
 * Halfway through an open wall, it can be seen on both sides.
 */
export function between(from: number, to: number, side: number, share: number): Point[] {
  const [start, end] = [middle(from, side), middle(to, side)]
  const by = step(start, end)
  const place = along(start, by, share)
  return crosses(start, by, end) ? [place, along(end, by, share - 1)] : [place]
}

/** A line from the middle of one cell towards its neighbour, as SVG path data. */
export function stretch(from: number, to: number, side: number, share: number): string {
  const [start, end] = [middle(from, side), middle(to, side)]
  const by = step(start, end)
  const near = `M${text(start)}L${text(along(start, by, share))}`
  if (!crosses(start, by, end)) return near
  return `${near}M${text(along(end, by, -1))}L${text(along(end, by, share - 1))}`
}

/** A line through the middle of some cells, each of which touches the next. */
export function line(cells: number[], side: number): string {
  return cells
    .map((cell, at) => {
      if (at === 0) return `M${text(middle(cell, side))}`
      const [start, end] = [middle(cells[at - 1]!, side), middle(cell, side)]
      const by = step(start, end)
      const gap = crosses(start, by, end)
        ? `L${text(along(start, by, 1))}M${text(along(end, by, -1))}`
        : ''
      return `${gap}L${text(end)}`
    })
    .join('')
}

export const angle: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 }
