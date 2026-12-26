/** The sides that a pipe leads to: 1 is up, 2 right, 4 down and 8 left. */
export type Ends = number

export const sides = [1, 2, 4, 8]
/** Steps to the next column and row, by side. */
const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const

/** The same tile after a quarter turn clockwise. */
export const turned = (ends: Ends): Ends => ((ends << 1) | (ends >> 3)) & 15

/**
 * Quarter turns that lead from one way to lie to another, the short way round.
 * `left` settles it if both ways are as long, or if they look the same.
 */
export function between(from: Ends, to: Ends, left = false): number {
  if (from === to) return 0
  if (turned(from) === to) return left && turned(to) === from ? -1 : 1
  return turned(to) === from ? -1 : left ? -2 : 2
}

/** The cell next to another one, unless the edge is there. The left and right edges may touch. */
export function beside(cell: number, side: number, width: number, cells: number, wraps = false) {
  const [across, down] = steps[side]!
  const column = (cell % width) + across
  const row = Math.floor(cell / width) + down
  if (!wraps && (column < 0 || column >= width)) return undefined
  const other = row * width + ((column + width) % width)
  return other < 0 || other >= cells ? undefined : other
}

/** Where the pipes around a cell lead into it. */
export function met(tiles: Ends[], cell: number, width: number, wraps = false): Ends {
  return sides.reduce((ends, bit, side) => {
    const other = beside(cell, side, width, tiles.length, wraps)
    const back = sides[(side + 2) % 4]!
    return other !== undefined && tiles[other]! & back ? ends | bit : ends
  }, 0)
}

/** Where a pipe leaves its tile on each side, in an SVG of 10 by 10. */
const doors = ['5 0', '10 5', '5 10', '0 5']

/** The way along the middle of a pipe. A bend is round. */
export function pipe(ends: Ends): string {
  const open = [0, 1, 2, 3].filter((side) => ends & sides[side]!)
  const [first, second] = open
  if (open.length === 2 && (first! + second!) % 2 === 1) {
    return `M${doors[first!]}Q5 5 ${doors[second!]}`
  }
  return open
    .map((side) => {
      const through = side < 2 && open.includes(side + 2)
      if (side >= 2 && open.includes(side - 2)) return ''
      return `M${doors[side]}L${through ? doors[side + 2] : '5 5'}`
    })
    .join('')
}
