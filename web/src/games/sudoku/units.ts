/** The rows, columns and boxes of a grid, and its diagonals if they count, as lists of cells. */
export function units(
  side: number,
  [width, height]: readonly [number, number],
  diagonals = false,
): number[][] {
  const all = Array.from({ length: side }, (_, at) => at)
  const rows = all.map((row) => all.map((column) => row * side + column))
  const columns = all.map((column) => all.map((row) => row * side + column))
  const boxes = all.map((box) => {
    const [left, top] = [(box % height) * width, Math.floor(box / height) * height]
    return all.map((at) => (top + Math.floor(at / width)) * side + left + (at % width))
  })
  const slants = [all.map((at) => at * side + at), all.map((at) => (at + 1) * (side - 1))]
  return [...rows, ...columns, ...boxes, ...(diagonals ? slants : [])]
}

/** The cells of all units that were not full before, but are now. */
export function finished(before: number[], now: number[], units: number[][]): number[] {
  const full = (digits: number[], unit: number[]) => unit.every((cell) => digits[cell]! > 0)
  const new_ = units.filter((unit) => full(now, unit) && !full(before, unit))
  return [...new Set(new_.flat())]
}

/** The digits in a set, which has the digit 1 in the lowest bit. */
export function digitsIn(set: number): number[] {
  return Array.from({ length: 9 }, (_, at) => at + 1).filter((digit) => set & (1 << (digit - 1)))
}
