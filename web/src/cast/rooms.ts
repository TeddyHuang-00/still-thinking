import type { Places } from './actor.svelte'
import type { HostId } from './hosts'

/**
 * As high as it is wide, or a strip with words beside the face, or behind a whole page. The number
 * is width by height.
 */
const shapes = { room: 1, strip: 3, page: 1.6 }
export type Shape = keyof typeof shapes

const pictures = import.meta.glob<string>('./pictures/*/{room,strip,page}-*.avif', {
  eager: true,
  query: '?url',
  import: 'default',
})

/** Everybody has a room of their own, by day and by night. */
export const roomOf = (host: HostId, shape: Shape, night: boolean): string =>
  pictures[`./pictures/${host}/${shape}-${night ? 'night' : 'day'}.avif`]!

/** Things in a room that something happens to, in widths and heights of the picture. */
const things: Partial<Record<HostId, Partial<Record<Shape, Places>>>> = {
  noodle: { room: { cabin: [0.187, 0.314], 'far cabin': [0.82, 0.318] } },
  woolly: { room: { cup: [0.852, 0.628] } },
}

/** Where they are if the picture covers a place that is so many times as wide as high. */
export function thingsIn(host: HostId, shape: Shape, aspect: number): Places {
  // The dock follows the left ribbon, between the ear and the waving hand.
  if (host === 'bunny') {
    if (shape === 'strip') return { dock: [0.17 / aspect, 0.48] }
    if (shape === 'room') {
      // In a tall room the host is framed from the bottom.
      const ribbon = Math.max(0.36, 0.49 - 0.14 * aspect, 1 - 1.35 * aspect)
      return { dock: [0.17, ribbon] }
    }
  }
  const wider = aspect / shapes[shape]
  const [across, down] = [Math.max(1, 1 / wider), Math.max(1, wider)]
  const covered = ([x, y]: Places[string]): Places[string] => [
    0.5 + (x - 0.5) * across,
    0.5 + (y - 0.5) * down,
  ]
  const all = Object.entries(things[host]?.[shape] ?? {})
  return Object.fromEntries(all.map(([name, at]) => [name, covered(at)]))
}
