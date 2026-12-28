/** A height for each point of a grid with as many rows as columns. */
export type Heights = Float64Array

/** The sides of a square between four points: up, right, down and left. */
const [UP, RIGHT, DOWN, LEFT] = [0, 1, 2, 3]

/**
 * Where a line enters and leaves a square, with the low corners on its left. The bits say
 * which are low: up left, up right, down right and down left.
 */
const ways: number[][][] = [
  [],
  [[UP, LEFT]],
  [[RIGHT, UP]],
  [[RIGHT, LEFT]],
  [[DOWN, RIGHT]],
  [
    [UP, LEFT],
    [DOWN, RIGHT],
  ],
  [[DOWN, UP]],
  [[DOWN, LEFT]],
  [[LEFT, DOWN]],
  [[UP, DOWN]],
  [
    [RIGHT, UP],
    [LEFT, DOWN],
  ],
  [[RIGHT, DOWN]],
  [[LEFT, RIGHT]],
  [[UP, RIGHT]],
  [[LEFT, UP]],
  [],
]

/**
 * The outline of all that is lower than a level, as SVG path data. `scale` is the distance
 * between two points, of which the first is at `start`. The outer points should be high.
 */
export function outline(
  heights: Heights,
  points: number,
  level: number,
  scale: number,
  start: number,
): string {
  /** From where a line enters a square to where it leaves it, by the number of the side. */
  const next = new Map<number, number>()
  for (let y = 0; y < points - 1; y++) {
    for (let x = 0; x < points - 1; x++) {
      const at = y * points + x
      const low =
        (heights[at]! < level ? 1 : 0) |
        (heights[at + 1]! < level ? 2 : 0) |
        (heights[at + points + 1]! < level ? 4 : 0) |
        (heights[at + points]! < level ? 8 : 0)
      if (low === 0 || low === 15) continue
      // Each side belongs to the point that it starts from: even ones go right, odd ones down.
      const sides = [2 * at, 2 * (at + 1) + 1, 2 * (at + points), 2 * at + 1]
      for (const [from, to] of ways[low]!) next.set(sides[from!]!, sides[to!]!)
    }
  }

  const place = (side: number) => {
    const at = side >> 1
    const down = side & 1
    const [here, there] = [heights[at]!, heights[at + (down ? points : 1)]!]
    const share = (level - here) / (there - here)
    const x = (at % points) + (down ? 0 : share)
    const y = Math.floor(at / points) + (down ? share : 0)
    return `${(start + x * scale).toFixed(1)} ${(start + y * scale).toFixed(1)}`
  }

  let path = ''
  for (const first of next.keys()) {
    let side: number | undefined = first
    let ring = ''
    while (side !== undefined && next.has(side)) {
      ring += `${ring ? 'L' : 'M'}${place(side)}`
      const after: number = next.get(side)!
      next.delete(side)
      side = after
    }
    path += `${ring}Z`
  }
  return path
}
