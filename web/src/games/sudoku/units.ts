/** The rows, columns and boxes of a grid, as lists of cells. */
export function units(side: number, [width, height]: readonly [number, number]): number[][] {
  const all = Array.from({ length: side }, (_, at) => at)
  const rows = all.map((row) => all.map((column) => row * side + column))
  const columns = all.map((column) => all.map((row) => row * side + column))
  const boxes = all.map((box) => {
    const [left, top] = [(box % height) * width, Math.floor(box / height) * height]
    return all.map((at) => (top + Math.floor(at / width)) * side + left + (at % width))
  })
  return [...rows, ...columns, ...boxes]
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
