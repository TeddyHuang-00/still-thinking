/** Writing numbers and times, which depends on the language as well. */
import { numbers, type Notation } from './notation.svelte'

/** How a language writes them, as far as browsers don't know. */
export interface Style {
  /** Names of large numbers, each as many digits after the one before. */
  names: { digits: number; all: string[] }
  /** Days, hours, minutes and seconds. */
  units: [string, string, string, string]
  /** Goes between two units. */
  gap: string
  /** What divides thousands and what comes before a fraction, if not as in English. */
  marks?: [thousands: string, fraction: string]
}

export const english: Style = {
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
}

const known = (tag: string) => ({
  compact: new Intl.NumberFormat(tag, {
    notation: 'compact',
    minimumSignificantDigits: 3,
    maximumSignificantDigits: 3,
  }),
  moment: new Intl.DateTimeFormat(tag, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
  clock: new Intl.DateTimeFormat(tag, { timeStyle: 'medium' }),
  day: new Intl.DateTimeFormat(tag, { dateStyle: 'long', timeZone: 'UTC' }),
})

let browser = known('en')
let style = english

/** Goes on in another language, by what browsers call it. */
export function setLanguage(tag: string, its: Style) {
  browser = known(tag)
  style = its
}

/** A number that was written the English way, as the language would have it. */
const local = (number: string) =>
  style.marks ? number.replace(/[.,]/g, (mark) => style.marks![mark === ',' ? 0 : 1]) : number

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
  return local((first * 10 ** more).toFixed(Math.max(2 - more, 0))) + name(Math.floor(after / step))
}

const alphabet = [...'abcdefghijklmnopqrstuvwxyz']
/** The first four are what everybody knows. */
const letters = ['K', 'M', 'B', 'T', ...alphabet.flatMap((a) => alphabet.map((b) => a + b))]

const large: Record<Notation, (value: number) => string> = {
  short: (value) => (value < 1e15 ? browser.compact.format(value) : large.scientific(value)),
  names(value) {
    const { digits, all } = style.names
    const [first, after] = rounded(value)
    if (after >= digits * (all.length + 1)) return large.scientific(value)
    return named([first, after], digits, (at) => all[at - 1]!)
  },
  scientific: (value) => local(value.toExponential(2).replace('e+', 'e')),
  engineering: (value) => named(rounded(value), 3, (at) => `e${at * 3}`),
  letters: (value) => named(rounded(value), 3, (at) => letters[at - 1]!),
}

/** The smallest amount shown with a scale or an exponent. */
export const COMPACT_FROM = 100_000

/** For stock and income. Rounds down, so that it never seems enough too early. */
export function amount(value: number, notation = numbers.notation): string {
  if (value >= COMPACT_FROM) return large[notation](value)
  if (value >= 100) return local(plain.format(Math.floor(value)))
  if (value >= 10) return local((Math.floor(value * 10) / 10).toFixed(1))
  if (value >= 1) return local((Math.floor(value * 100) / 100).toFixed(2))
  return value === 0 ? '0' : local(small.format(value))
}

/** For what something costs. Rounds up, for the same reason. */
export function price(value: number): string {
  if (value < COMPACT_FROM) return local(plain.format(Math.ceil(value)))
  const step = 10 ** (Math.floor(Math.log10(value)) - 2)
  return amount(Math.ceil(value / step - 1e-9) * step)
}

/** For whole things, such as points. */
export function count(value: number): string {
  return value < COMPACT_FROM ? local(plain.format(value)) : amount(value)
}

/** Multipliers and counts, without needless zeros. */
export function times(value: number): string {
  return value < 100 ? local(String(Math.round(value * 100) / 100)) : amount(value)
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
export const moment = (at: number) => browser.moment.format(at)

export const clock = (at: number) => browser.clock.format(at)

/** A day such as `2027-01-31`. */
export const day = (date: string) => browser.day.format(new Date(date))
