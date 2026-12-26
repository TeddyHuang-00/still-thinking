/** Writing numbers and times. Kept with the wording, since languages differ. */

const plain = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
const small = new Intl.NumberFormat('en', { maximumSignificantDigits: 2 })
const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  minimumSignificantDigits: 3,
  maximumSignificantDigits: 3,
})

/** For stock and income. Rounds down, so that it never seems enough too early. */
export function amount(value: number): string {
  if (value >= 1e15) return value.toExponential(2).replace('e+', 'e')
  if (value >= 1e5) return compact.format(value)
  if (value >= 100) return plain.format(Math.floor(value))
  if (value >= 10) return (Math.floor(value * 10) / 10).toFixed(1)
  if (value >= 1) return (Math.floor(value * 100) / 100).toFixed(2)
  return value === 0 ? '0' : small.format(value)
}

/** For what something costs. Rounds up, for the same reason. */
export function price(value: number): string {
  if (value < 1e5) return plain.format(Math.ceil(value))
  const step = 10 ** (Math.floor(Math.log10(value)) - 2)
  return amount(Math.ceil(value / step - 1e-9) * step)
}

/** For whole things, such as points. */
export function count(value: number): string {
  return value < 1e5 ? plain.format(value) : amount(value)
}

/** Multipliers and counts, without needless zeros. */
export function times(value: number): string {
  return value < 100 ? String(Math.round(value * 100) / 100) : amount(value)
}

/** The two largest units, such as 4m 10s. */
export function duration(seconds: number): string {
  const whole = Math.ceil(seconds)
  const units: [string, number][] = [
    ['d', 86_400],
    ['h', 3600],
    ['m', 60],
    ['s', 1],
  ]
  const at = Math.max(
    units.findIndex(([, size]) => whole >= size),
    0,
  )
  let left = whole
  const parts = units.slice(at, at + 2).map(([unit, size]) => {
    const count = Math.floor(left / size)
    left -= count * size
    return count > 0 ? `${count}${unit}` : ''
  })
  return parts.filter(Boolean).join(' ') || '0s'
}
