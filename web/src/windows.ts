import type { PageId } from './engine/games'
import { load } from './pages'
import { latest, newsSince } from './releases/news'
import { languages, speech, withAlbum, withMenu } from './text/speech.svelte'
import { isSparing } from './sparing'
import { ahead } from './themes/ahead'
import { appearance } from './themes/appearance.svelte'
import { panels } from './ui/panels'

/**
 * What opens on top of the page, those first that are likely to open first. The game
 * starts without them, and they arrive while the player plays.
 */
export const windows = {
  // It lists the keys of all games.
  menu: () =>
    Promise.all([withMenu(import('./ui/Menu.svelte')), speech.need('later')]).then(([it]) => it),
  languages: () => withMenu(import('./ui/Languages.svelte')),
  report: () => withMenu(import('./ui/Report.svelte')),
  records: () => withAlbum(import('./ui/Records.svelte')),
  news: () => withAlbum(import('./ui/News.svelte')),
  share: () => withAlbum(import('./ui/share/Share.svelte')),
  changes: (since = latest - 1) =>
    withMenu(Promise.all([import('./ui/WhatsNew.svelte'), newsSince(since)])),
  away: () =>
    Promise.all([import('./ui/AwayDialog.svelte'), speech.need('upgrades')]).then(([it]) => it),
  reminder: () => withMenu(import('./ui/Reminder.svelte')),
  versus: () => withMenu(import('./ui/Versus.svelte')),
  fetching: () => import('./ui/Fetching.svelte'),
  edge: () => import('./ui/Edge.svelte'),
}

/** Waits until neither the player nor the page keeps the browser busy. */
const idle = () =>
  new Promise((resolve) => {
    // Safari can't tell.
    if ('requestIdleCallback' in window) requestIdleCallback(resolve, { timeout: 2000 })
    else setTimeout(resolve, 200)
  })

/** The names of the languages have letters that the one in use may do without. */
function fetchLetters() {
  const { fontFamily, fontWeight } = getComputedStyle(document.body)
  return document.fonts.load(`${fontWeight} 1em ${fontFamily}`, Object.values(languages).join(''))
}

/** The menu shows them as soon as it opens, if the theme has any. */
const fetchPictures = () =>
  Promise.all(
    appearance.offered.map(([, option]) => {
      if (option.is === 'choice' && option.pictures) return ahead(option.of.map(option.pictures))
    }),
  )

/** What the browser's own timeline calls the moment from which nothing is missing. */
const ALL_HERE = 'all here'

const jobs: (() => Promise<unknown>)[] = []
const scheduled = new Set<PageId>()
let running = false

/** Leave the network free for the board. A missing file does not cancel unrelated jobs. */
async function warm() {
  running = true
  try {
    while (jobs.length > 0) {
      await idle()
      if (isSparing() || !navigator.onLine) return
      await Promise.allSettled(jobs.splice(0, 2).map(async (get) => get()))
    }
    performance.mark(ALL_HERE)
  } finally {
    running = false
  }
}

/** Schedule each page once, including ones unlocked while playing. */
export function fetchAhead(pages: readonly { id: PageId }[]) {
  if (isSparing() || !navigator.onLine) return
  const first = scheduled.size === 0
  if (first) jobs.push(...Object.values(windows))
  for (const { id } of pages) {
    if (scheduled.has(id)) continue
    scheduled.add(id)
    if (id !== 'mines') jobs.push(() => load(id))
  }
  if (first) jobs.push(...Object.values(panels), fetchPictures, fetchLetters)
  if (!running && jobs.length > 0) void warm()
}
