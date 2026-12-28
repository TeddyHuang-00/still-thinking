/** Petals around the origin, as one path. Each is a drop that starts in the middle. */
export function petals(count: number, long: number, wide: number): string {
  const round = (value: number) => value.toFixed(2)
  return Array.from({ length: count }, (_, at) => {
    const angle = (at * 2 * Math.PI) / count - Math.PI / 2
    const [x, y] = [Math.cos(angle), Math.sin(angle)]
    const point = (along: number, beside: number) =>
      `${round(along * x - beside * y)} ${round(along * y + beside * x)}`
    return `M0 0C${point(long * 0.35, wide)} ${point(long, wide)} ${point(long, 0)}S${point(long * 0.35, -wide)} 0 0Z`
  }).join('')
}

/** Where tufts of grass grow on a lawn: here and there, and always in the same places. */
export const tufts = (side: number) =>
  Array.from({ length: side * side }, (_, cell) => [cell % side, Math.floor(cell / side)] as const)
    .filter(([column, row]) => (column * column * 7 + row * row * 5 + column * row * 3) % 13 === 4)
    .map(([column, row]) => [column * 10 + 5, row * 10 + 5] as const)
