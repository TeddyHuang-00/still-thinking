import type { Colours } from '../../cast/hosts'
import { contrast, DARK, games, LIGHT, mix, until, type Time } from '../hosted/colours'
import type { Palette } from '../types'

/** Signs of the host all over the page, so faint that nobody has to look at them. */
function motif(sign: string, colour: string, alpha: number): string {
  const one = `<path d='${sign}'/>`
  const all = `<g fill='${colour}' fill-opacity='${alpha}'><g transform='translate(18 20) rotate(-14 12 12)'>${one}</g><g transform='translate(82 84) rotate(12 12 12)'>${one}</g></g>`
  const image = `<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128'>${all}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(image)}")`
}

/** Keys are dark by day as well. */
export function deck({ ink, soft, pale, card }: Colours, night: boolean) {
  const ground = night ? mix(pale, '#000000', 0.12) : mix(ink, '#1a2038', 0.55)
  const key = night ? mix(card, LIGHT, 0.07) : mix(ground, LIGHT, 0.13)
  const readable = (colour: string) => until(colour, LIGHT, ground, key)
  return {
    '--deck': ground,
    '--deck-key': key,
    '--deck-line': mix(key, LIGHT, 0.16),
    '--deck-edge': mix(ground, '#000000', 0.55),
    '--deck-text': mix(ground, LIGHT, 0.95),
    '--deck-soft': readable(mix(ground, LIGHT, 0.66)),
    '--deck-accent': readable(soft),
    '--deck-danger': readable('#ff9a92'),
    '--deck-charge': games.night.snake.accent,
  }
}

export function palette(colours: Colours, sign: string, time: Time): Palette {
  const { ink, accent, soft, pale, sky, second, card } = colours
  const night = time === 'night'
  // Letters on it are white, by day and by night.
  const host = until(accent, '#000000', LIGHT)
  // Where something is, or can be put in
  const slot = night ? mix(pale, sky, 0.6) : mix(card, sky, 0.55)
  return {
    scheme: night ? 'dark' : 'light',
    background: pale,
    surface: card,
    text: ink,
    textSoft: until(mix(ink, card, 0.36), ink, card, pale, slot),
    line: mix(card, ink, night ? 0.24 : 0.18),
    outline: night ? mix(card, ink, 0.42) : ink,
    danger: night ? '#ff9a92' : '#b8262f',
    games: games[time],
    own: {
      '--host': host,
      '--on-host': LIGHT,
      // The same for letters and lines, which have to be seen on the page.
      '--host-ink': night ? until(soft, LIGHT, card, pale) : until(accent, ink, card, pale),
      '--host-soft': soft,
      '--host-sky': sky,
      '--slot': slot,
      '--second': second,
      '--on-second': contrast(DARK, second) > contrast(LIGHT, second) ? DARK : LIGHT,
      '--stroke': night ? mix(pale, '#000000', 0.62) : ink,
      ...deck(colours, night),
      '--motif': motif(sign, night ? LIGHT : accent, night ? 0.035 : 0.08),
    },
  }
}
