/**
 * For pages that ask for files of an older release, which may be gone. The game is saved
 * after every move, so nothing gets lost by starting it again.
 */

const KEY = 'still-thinking:builds'

/** What tells one build from another. */
const buildOf = (page: Document) =>
  page.querySelector('script[type="module"][src]')?.getAttribute('src')

/** Gets the page past the cache, which is where a reload looks first on some devices. */
const refetch = () => fetch(location.href, { cache: 'reload' })

/** Starts the game again if there is a newer version of it, or `anyway`. */
export async function renew(anyway = false) {
  if (anyway) {
    await refetch().catch(() => {})
    return location.reload()
  }
  const response = await refetch()
  if (!response.ok) return
  const next = buildOf(new DOMParser().parseFromString(await response.text(), 'text/html'))
  const current = buildOf(document)
  const left: string[] = JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
  // Caches may still give out the old page now and then.
  if (!next || !current || next === current || left.includes(next)) return
  sessionStorage.setItem(KEY, JSON.stringify([...left, current]))
  location.reload()
}
