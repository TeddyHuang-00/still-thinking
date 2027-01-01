import { latest, newsSince } from './releases/news'
import { languages, speech, withAlbum, withMenu } from './text/speech.svelte'
import { isSparing } from './sparing'
import { ahead } from './themes/ahead'
import { appearance } from './themes/appearance.svelte'
import { furnishAhead } from './ui/beside.svelte'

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
  away: () => import('./ui/AwayDialog.svelte'),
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

let begun = false

/**
 * Fetches all of them, one after the other, so that each opens at once. Without a
 * connection, they are fetched when they are needed.
 */
export async function fetchAhead() {
  if (begun || isSparing()) return
  begun = true
  for (const fetchOne of [furnishAhead, ...Object.values(windows)]) {
    await idle()
    await fetchOne()
  }
  await fetchPictures()
  await fetchLetters()
  performance.mark(ALL_HERE)
}
