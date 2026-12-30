import type { Colours } from '../../cast/hosts'
import { contrast, DARK, games, LIGHT, mix, until, type Time } from '../hosted/colours'
import type { Palette } from '../types'

const GOLD = { day: '#b98a3c', night: '#dcb670' }

/** How far the corners of a plate are cut, and how far inside its thin line is. */
interface Cut {
  notch: number
  inset: number
}
const LARGE: Cut = { notch: 14, inset: 6 }
const SMALL: Cut = { notch: 7, inset: 3.5 }

/** A square of a size, whose corners are cut out round. */
function notched(size: number, notch: number, inset: number): string {
  const [from, to] = [inset, size - inset]
  const [a, b] = [from + notch, to - notch]
  const arc = `A${notch} ${notch} 0 0 0`
  return `M${a} ${from}H${b}${arc} ${to} ${a}V${b}${arc} ${b} ${to}H${a}${arc} ${from} ${b}V${a}${arc} ${a} ${from}Z`
}

/**
 * Paper with a thin line of gold, as a picture that a border is cut from. Whatever the size of a
 * box, its corners stay as they are, and nothing has to be masked. `EDGE` is how much of the
 * picture they take.
 */
const EDGE = 1.5
function plate(paper: string, alpha: number, line: string, rim: string, { notch, inset }: Cut) {
  const size = 2 * EDGE * (notch + inset) + 20
  const image = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><path d='${notched(size, notch, 0.5)}' fill='${paper}' fill-opacity='${alpha}' stroke='${rim}' stroke-opacity='.45'/><path d='${notched(size, notch - 1, inset)}' fill='none' stroke='${line}' stroke-opacity='.75'/></svg>`
  const edge = EDGE * (notch + inset)
  return `url("data:image/svg+xml,${encodeURIComponent(image)}") ${edge} fill / ${edge}px stretch`
}

export function palette(colours: Colours, _sign: string, time: Time): Palette {
  const { ink, accent, soft, pale, sky, card } = colours
  const night = time === 'night'
  const gold = GOLD[time]
  // Letters on it are white, by day and by night.
  const host = until(accent, '#000000', LIGHT)
  // Where something is, or can be put in
  const slot = night ? mix(card, '#000000', 0.32) : mix(card, sky, 0.5)
  const rim = night ? '#000000' : ink
  return {
    scheme: night ? 'dark' : 'light',
    background: night ? mix(pale, '#000000', 0.2) : pale,
    surface: card,
    text: ink,
    textSoft: until(mix(ink, card, 0.3), ink, card, pale, slot),
    line: mix(card, ink, night ? 0.24 : 0.16),
    outline: mix(card, gold, 0.8),
    danger: night ? '#ff9a92' : '#b8262f',
    games: games[time],
    own: {
      '--host': host,
      '--on-host': LIGHT,
      '--host-ink': night ? until(soft, LIGHT, card, pale) : until(accent, ink, card, pale),
      '--host-soft': soft,
      '--host-sky': sky,
      '--slot': slot,
      '--gold': gold,
      // What tiles go on to
      '--second': gold,
      // The same for letters.
      '--gold-ink': until(gold, night ? LIGHT : '#000000', card, pale, slot),
      '--on-second': contrast(DARK, gold) > contrast(LIGHT, gold) ? DARK : LIGHT,
      '--plate-solid': plate(card, 1, gold, rim, LARGE),
      '--plate-sheer': plate(card, night ? 0.86 : 0.9, gold, rim, LARGE),
      '--plate-small': plate(card, 1, gold, rim, SMALL),
      '--plate-slot': plate(slot, 1, gold, rim, SMALL),
      '--line-small': plate(card, 0, gold, rim, SMALL),
    },
  }
}
