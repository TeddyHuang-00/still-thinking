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
  bunny: { room: { dock: [0.188, 0.397] }, strip: { dock: [0.5, 0.158] } },
  noodle: { room: { cabin: [0.186, 0.311], 'far cabin': [0.814, 0.314] } },
  woolly: { room: { cup: [0.857, 0.592] } },
}

/** Where they are if the picture covers a place that is so many times as wide as high. */
export function thingsIn(host: HostId, shape: Shape, aspect: number): Places {
  const wider = aspect / shapes[shape]
  const [across, down] = [Math.max(1, 1 / wider), Math.max(1, wider)]
  const covered = ([x, y]: Places[string]): Places[string] => [
    0.5 + (x - 0.5) * across,
    0.5 + (y - 0.5) * down,
  ]
  const all = Object.entries(things[host]?.[shape] ?? {})
  return Object.fromEntries(all.map(([name, at]) => [name, covered(at)]))
}
