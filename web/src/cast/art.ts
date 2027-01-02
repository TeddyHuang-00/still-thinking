import { prefersReducedMotion } from 'svelte/motion'
import { isSparing } from '../sparing'
import type { HostId } from './hosts'
import { BROAD, type Eyes } from './shots'

/**
 * Finds the drawings of each host, which the build makes from those in `art`. To add one, give it
 * a folder there, say in `acting` how it moves, and list it in `hosts.ts`.
 */
const drawings = import.meta.glob<string>(
  './pictures/*/{atlas,atlas-small,atlas-fine,props,icon,faces,still}.avif',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)
const drawing = (host: HostId, name: string) => drawings[`./pictures/${host}/${name}.avif`] ?? ''

/** The same pieces at three resolutions. Start small when the host sits above the board. */
const atlases = { 0.5: 'atlas-small', 1: 'atlas', 2: 'atlas-fine' } as const
export type Detail = keyof typeof atlases
export const initialDetail = (): Detail => (matchMedia(BROAD).matches ? 1 : 0.5)
export const atlasOf = (id: HostId, detail = initialDetail()) => drawing(id, atlases[detail])

/** Things for little scenes. Not everybody has any. */
export const propsOf = (id: HostId) => drawing(id, 'props')
export const stillOf = (id: HostId) => drawing(id, 'still')
export const iconOf = (id: HostId) => drawing(id, 'icon')
export const facesOf = (id: HostId) => drawing(id, 'faces')

/** Take the same path for advance downloads and the actual performance. */
export const usePortrait = () => prefersReducedMotion.current || isSparing()
const eyes = import.meta.glob<Eyes>('./pictures/*/eyes.json', {
  eager: true,
  import: 'default',
})
export const eyesOf = (id: HostId) => eyes[`./pictures/${id}/eyes.json`]!
