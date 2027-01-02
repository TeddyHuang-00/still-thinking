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

/** Cache the bends for a whole step. Only the ends and wall crossings move per frame. */
function middlePath(cells: number[], side: number, from = 0) {
  const walls: { before: string; end: Point; by: Point }[] = []
  let start = middle(cells[from]!, side)
  let path = text(start)
  for (let i = from + 1; i < cells.length; i++) {
    const end = middle(cells[i]!, side)
    const by = step(start, end)
    if (crosses(start, by, end)) {
      walls.push({ before: path + 'L' + text(along(start, by, 1)), end, by })
      path = ''
    }
    path += 'L' + text(end)
    start = end
  }

  return (share: number) => {
    // SVG restarts its dashes after every M. Give the new stroke the same
    // fraction of a cell off-screen so even a row of beads glides through.
    let way = ''
    for (const { before, end, by } of walls) {
      way += before + 'M' + text(along(end, by, -1 - share))
    }
    return way + path
  }
}

/** A stationary line through the middle of the cells. */
export function line(cells: number[], side: number): string {
  return 'M' + middlePath(cells, side)(0)
}

/**
 * The outline must turn at the neck and at the tail, without a pair of
 * overlapping end caps. Only an open wall can break the stroke.
 */
export function glide(cells: number[], side: number, left?: number) {
  const [head, neck] = [cells[0]!, cells[1]!]
  const body = middlePath(cells, side, 1)
  const tail = cells.at(-1)!

  return (share: number) => {
    const heads = between(neck, head, side, share)
    let way = ''
    if (heads[1] && share > 0) {
      const outside = between(neck, head, side, 0)[1]!
      way += `M${text(heads[1])}L${text(outside)}`
    }
    way += share === 0 ? 'M' : `M${text(heads[0]!)}L`
    way += body(share === 1 ? 0 : share)

    if (left !== undefined && share < 1) {
      const [near, far] = between(tail, left, side, 1 - share)
      way += 'L' + text(near!)
      if (far) {
        const outside = between(tail, left, side, -share)[1]!
        way += `M${text(outside)}L${text(far)}`
      }
    }
    return { heads, way }
  }
}

export const angle: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 }
