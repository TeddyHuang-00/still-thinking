/**
 * For pages that are older than the release, whose files may be gone. While the
 * browser can't save, reloading would erase everything since the last good write.
 */

import { engine } from './engine/client.svelte'
import { session } from './preferences'

const KEY = 'still-thinking:builds'

/** What tells one build from another. */
const buildOf = (page: Document) =>
  page.querySelector('script[type="module"][src]')?.getAttribute('src')

/** Gets the page past the cache, which is where a reload looks first on some devices. */
const refetch = () => fetch(location.href, { cache: 'reload' })

/** The builds that this tab has moved on from. Caches may still give them out now and then. */
const left = () => session.list(KEY)

/** Whether there is a newer version of the game than the one that is running. */
export async function isOutdated(): Promise<boolean> {
  const response = await refetch()
  if (!response.ok) throw new Error(`The page is missing: ${response.status}`)
  const next = buildOf(new DOMParser().parseFromString(await response.text(), 'text/html'))
  const current = buildOf(document)
  return Boolean(next && current) && next !== current && !left().includes(next!)
}

/** An explicit refresh is also allowed to bring back the same version. */
export async function renew(reason: 'automatic' | 'manual') {
  if (!engine.saving) return
  const newer = await isOutdated()
  // Saving may have stopped while the page was on its way.
  if (!engine.saving) return
  // Without a record of this build, automatic reloads could loop forever.
  const remembered = newer && session.set(KEY, JSON.stringify([...left(), buildOf(document)]))
  if (remembered || reason === 'manual') location.reload()
}

/** A crashed game can only restart. A playable one may have unsaved moves. */
export async function restart() {
  await refetch().catch(() => {})
  if (engine.saving || engine.phase.name !== 'playing') location.reload()
}
