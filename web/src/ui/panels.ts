import { speech } from '../text/speech.svelte'
import { needIcons } from './icons'

/** Secondary controls can arrive while the board is already playable. */
export const panels = {
  bots: () => import('./Bots.svelte').then((module) => module.default),
  queue: () =>
    Promise.all([import('./Queue.svelte'), needIcons()]).then(([module]) => module.default),
  surge: () =>
    Promise.all([import('./Surge.svelte'), needIcons()]).then(([module]) => module.default),
  wanted: () =>
    Promise.all([import('./Wanted.svelte'), speech.need('later')]).then(
      ([module]) => module.default,
    ),
  shop: () => import('./Shop.svelte').then((module) => module.default),
}
