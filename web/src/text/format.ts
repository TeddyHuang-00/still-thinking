/** Writing numbers and times, which depends on the language as well. */

interface Style {
  compact: Intl.NumberFormat
  /** Days, hours, minutes and seconds. */
  units: [string, string, string, string]
  /** Goes between two units. */
  gap: string
  moment: Intl.DateTimeFormat
  clock: Intl.DateTimeFormat
  day: Intl.DateTimeFormat
}

const compact = (language: string) =>
  new Intl.NumberFormat(language, {
    notation: 'compact',
    minimumSignificantDigits: 3,
    maximumSignificantDigits: 3,
  })

const moments = (language: string) =>
  new Intl.DateTimeFormat(language, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const days = (language: string) =>
  new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' })

const clocks = (language: string) => new Intl.DateTimeFormat(language, { timeStyle: 'medium' })

const styles: Record<'en' | 'zh', Style> = {
  en: {
    compact: compact('en'),
    units: ['d', 'h', 'm', 's'],
    gap: ' ',
    moment: moments('en'),
    clock: clocks('en'),
    day: days('en'),
  },
  zh: {
    compact: compact('zh-CN'),
    units: ['天', '小时', '分', '秒'],
    gap: '',
    moment: moments('zh-CN'),
    clock: clocks('zh-CN'),
    day: days('zh-CN'),
  },
}

let style = styles.en

export function setLanguage(language: keyof typeof styles) {
  style = styles[language]
}

const plain = new Intl.NumberFormat('en', { maximumFractionDigits: 0 })
const small = new Intl.NumberFormat('en', { maximumSignificantDigits: 2 })

/** For stock and income. Rounds down, so that it never seems enough too early. */
export function amount(value: number): string {
  if (value >= 1e15) return value.toExponential(2).replace('e+', 'e')
  if (value >= 1e5) return style.compact.format(value)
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

const sizes = [86_400, 3600, 60, 1]

/** The two largest units, such as 4m 10s. */
export function duration(seconds: number): string {
  const whole = Math.ceil(seconds)
  const at = Math.max(
    sizes.findIndex((size) => whole >= size),
    0,
  )
  let left = whole
  const parts = sizes.slice(at, at + 2).map((size, after) => {
    const count = Math.floor(left / size)
    left -= count * size
    return count > 0 ? `${count}${style.units[at + after]}` : ''
  })
  return parts.filter(Boolean).join(style.gap) || `0${style.units[3]}`
}

/** A day and a time, given in milliseconds since 1970. */
export const moment = (at: number) => style.moment.format(at)

export const clock = (at: number) => style.clock.format(at)

/** A day such as `2027-01-31`. */
export const day = (date: string) => style.day.format(new Date(date))
