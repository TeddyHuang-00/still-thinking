/** Writing numbers and times, which depends on the language as well. */
import { numbers, type Notation } from './notation.svelte'

interface Style {
  compact: Intl.NumberFormat
  /** Names of large numbers, each as many digits after the one before. */
  names: { digits: number; all: string[] }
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
    names: {
      digits: 3,
      all: [
        ...['K', 'M', 'B', 'T'],
        // Without the space, 100Oc would look like 1000c.
        ...['Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'].map((name) => `\u00a0${name}`),
        ...['', 'U', 'D', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'].map((ones) => `\u00a0${ones}Dc`),
        '\u00a0Vg',
      ],
    },
    units: ['d', 'h', 'm', 's'],
    gap: ' ',
    moment: moments('en'),
    clock: clocks('en'),
    day: days('en'),
  },
  zh: {
    compact: compact('zh-CN'),
    names: { digits: 4, all: [...'万亿兆京垓秭穰沟涧正载极'] },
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

/** The first three digits of a number, and how many there are after the first. */
function rounded(value: number): [first: number, after: number] {
  const [first, after] = value.toExponential(2).split('e')
  return [Number(first), Number(after)]
}

/** Three digits before a name for `step` more digits each, such as 12.3M. */
function named([first, after]: [number, number], step: number, name: (at: number) => string) {
  const more = after % step
  return (first * 10 ** more).toFixed(Math.max(2 - more, 0)) + name(Math.floor(after / step))
}

const alphabet = [...'abcdefghijklmnopqrstuvwxyz']
/** The first four are what everybody knows. */
const letters = ['K', 'M', 'B', 'T', ...alphabet.flatMap((a) => alphabet.map((b) => a + b))]

const large: Record<Notation, (value: number) => string> = {
  short: (value) => (value < 1e15 ? style.compact.format(value) : large.scientific(value)),
  names(value) {
    const { digits, all } = style.names
    const [first, after] = rounded(value)
    if (after >= digits * (all.length + 1)) return large.scientific(value)
    return named([first, after], digits, (at) => all[at - 1]!)
  },
  scientific: (value) => value.toExponential(2).replace('e+', 'e'),
  engineering: (value) => named(rounded(value), 3, (at) => `e${at * 3}`),
  letters: (value) => named(rounded(value), 3, (at) => letters[at - 1]!),
}

/** For stock and income. Rounds down, so that it never seems enough too early. */
export function amount(value: number, notation = numbers.notation): string {
  if (value >= 1e5) return large[notation](value)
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
