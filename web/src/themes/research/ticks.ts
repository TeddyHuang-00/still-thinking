/** Round numbers for an axis from `low` to `high`, both of which it covers. */
export function ticks(low: number, high: number, most = 5): number[] {
  const span = high - low
  if (!(span > 0) || !Number.isFinite(span)) return [0, 1]
  const rough = span / (most - 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((one) => one * power).find((one) => one >= rough * 0.999)!
  const [first, last] = [Math.floor(low / step + 1e-9), Math.ceil(high / step - 1e-9)]
  return Array.from({ length: last - first + 1 }, (_, at) => (first + at) * step)
}
