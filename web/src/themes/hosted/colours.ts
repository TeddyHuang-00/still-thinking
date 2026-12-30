import { hostIds, hosts, type Colours, type HostId } from '../../cast/hosts'
import type { Palette } from '../types'

export type Time = 'day' | 'night'

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))

/** A colour on the way from one to another. */
export function mix(from: string, to: string, share: number): string {
  const [a, b] = [channels(from), channels(to)]
  return `#${a
    .map((value, at) =>
      Math.round(value + (b[at]! - value) * share)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

export function contrast(one: string, other: string): number {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

/** What letters need, and a little more, since rounding takes some. */
export const READABLE = 4.6

/** Goes on towards black or white until letters can be read on it. */
export function until(colour: string, towards: string, ...others: string[]): string {
  let now = colour
  for (let share = 0; share <= 1; share += 0.02) {
    now = mix(colour, towards, share)
    if (others.every((other) => contrast(now, other) >= READABLE)) return now
  }
  return now
}

export const LIGHT = '#ffffff'
export const DARK = '#0b1024'

/** What the games make has the same colour with every host. */
export const games: Record<Time, Palette['games']> = {
  day: {
    mines: { accent: '#1a6f53', onAccent: LIGHT },
    merge: { accent: '#a94a17', onAccent: LIGHT },
    tower: { accent: '#7d3f98', onAccent: LIGHT },
    snake: { accent: '#7d5a00', onAccent: LIGHT },
    sudoku: { accent: '#24609c', onAccent: LIGHT },
    pipes: { accent: '#0f6b74', onAccent: LIGHT },
    nonogram: { accent: '#ad2f5f', onAccent: LIGHT },
    arrows: { accent: '#53660f', onAccent: LIGHT },
  },
  night: {
    mines: { accent: '#5fd0a4', onAccent: DARK },
    merge: { accent: '#ffa371', onAccent: DARK },
    tower: { accent: '#d8a4f1', onAccent: DARK },
    snake: { accent: '#ffd257', onAccent: DARK },
    sudoku: { accent: '#93c8ff', onAccent: DARK },
    pipes: { accent: '#74dbe0', onAccent: DARK },
    nonogram: { accent: '#ffa3c0', onAccent: DARK },
    arrows: { accent: '#c6db73', onAccent: DARK },
  },
}

type Paint = (colours: Colours, sign: string, time: Time) => Palette

/** The palettes of a theme in the colours of whoever is there, for the usual one and the others. */
export function palettesFor(usual: HostId, paint: Paint) {
  const of = (id: HostId): Record<string, Palette> => ({
    light: paint(hosts[id].day, hosts[id].sign, 'day'),
    dark: paint(hosts[id].night, hosts[id].sign, 'night'),
  })
  const others = hostIds.filter((id) => id !== usual)
  return { palettes: of(usual), styles: Object.fromEntries(others.map((id) => [id, of(id)])) }
}
