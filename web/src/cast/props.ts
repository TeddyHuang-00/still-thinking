import type { Prop, Stop } from './pkg/puppet'

/**
 * What the hosts have around them. Paths are `{ seconds: [x, y, from] }`: from a piece of the
 * drawing like `crown`, from the `.tip` of one, from a thing in the room, from the `middle`
 * between the eyes, or from `left` and `right`, the edges of the picture. Without that, x = 1 is beside the host, at eye height.
 * One step is as far as the eyes are apart.
 */

/** The same thing several times, each a little different */
export const each = (count: number, make: (index: number) => Prop): Prop[] =>
  Array.from({ length: count }, (_, index) => make(index))

/** From 0 to 1 and back, for a size or how much of something can be seen */
export const comes = (at: number, there: number, leaves: number, gone: number, full = 1) => ({
  [at]: 0,
  [there]: full,
  [leaves]: full,
  [gone]: 0,
})

/** Light catches something for a moment. */
export const glimmer = (on: string, at: number, size = 0.85): Prop => ({
  tile: 'glimmer',
  path: { [at]: [0, 0, on], [at + 0.7]: [0, 0, on] },
  size: { [at]: 0, [at + 0.22]: size, [at + 0.7]: 0 },
  turn: { [at]: 0, [at + 0.7]: 1.1 },
})

/** A light that flies and leaves a trail. It comes up and goes out at both ends of the way. */
export const comet = (tile: string, path: Prop['path'], size = 1.5, trail = 0.55): Prop => {
  const times = Object.keys(path).map(Number)
  const [start, end] = [Math.min(...times), Math.max(...times)]
  const fade = comes(start, start + 0.3, end - 0.25, end)
  return { tile, path, size: { [start]: size }, trail, fade }
}

/** Something that hangs from a pin and swings. It is there at the first of its angles, in radians. */
export function pennant(
  tile: string,
  [x, y]: [number, number],
  long: number,
  swing: Record<number, number>,
): Prop {
  const angles = Object.entries(swing).map(([at, angle]) => [Number(at), angle] as const)
  const at = Math.min(...angles.map(([time]) => time))
  const below = (angle: number): Stop => [
    x - long * Math.sin(angle),
    y + long * Math.cos(angle),
    'middle',
  ]
  const path: Prop['path'] = {}
  for (const [time, angle] of angles) path[time] = below(angle)
  // It unfolds from the pin.
  path[at] = [x, y, 'middle']
  path[at + 0.28] = below(swing[at]!)
  return { tile, path, size: { [at]: 0, [at + 0.28]: 1 }, turn: swing }
}
