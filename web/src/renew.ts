/**
 * For pages that are older than the release, whose files may be gone. The game is saved
 * after every move, so nothing gets lost by starting it again.
 */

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

/** Starts the game again if there is a newer version of it. */
export async function renew() {
  if (!(await isOutdated())) return
  // Without a record of this build, automatic reloads could loop forever.
  if (session.set(KEY, JSON.stringify([...left(), buildOf(document)]))) location.reload()
}

/** Starts the game again in any case. */
export async function restart() {
  await refetch().catch(() => {})
  location.reload()
}
