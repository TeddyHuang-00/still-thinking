import { engine } from '../engine/client.svelte'
import type { View } from '../engine/protocol'

const parts = {
  Queue: () => import('./Queue.svelte'),
  Surge: () => import('./Surge.svelte'),
}
type Part = keyof typeof parts

/** What stands beside the boards later in the game, as far as it has arrived. */
export const beside = $state<{
  [Name in Part]?: Awaited<ReturnType<(typeof parts)[Name]>>['default']
}>({})

async function need(part: Part) {
  if (!beside[part]) Object.assign(beside, { [part]: (await parts[part]()).default })
}

/** Fetches what a game has beside its boards by now. What fails is tried again later. */
export const furnish = ({ power, queue }: Partial<Pick<View, 'power' | 'queue'>>) =>
  Promise.allSettled([queue && need('Queue'), power?.surge && need('Surge')])

/** Fetches all of it, for a game that will have it one day. */
export const furnishAhead = () => Promise.all([need('Queue'), need('Surge')])

// A game that has them already begins with them, or they would push the rest around.
engine.prepare = furnish
