/** Leads to forms that are filled in as far as the game can. */
import { engine, type Phase } from '../engine/client.svelte'
import { pack } from '../engine/pack'
import { Storage } from '../engine/storage'

export const SOURCE = 'https://github.com/TeddyHuang-00/still-thinking'

/** Servers refuse longer addresses. */
const LONGEST = 7800

export interface Report {
  page: string
  version: string
  setup: string
  save: string
}

/** The names of the fields are those in `.github/ISSUE_TEMPLATE`. */
const form = (template: string, fields: object) =>
  `${SOURCE}/issues/new?${new URLSearchParams({ template, ...fields })}`

/** About a problem */
export function linkOf({ save, ...rest }: Report): { href: string; short: boolean } {
  if (!save) return { href: form('problem.yml', rest), short: true }
  const full = form('problem.yml', { ...rest, save })
  if (full.length <= LONGEST) return { href: full, short: true }
  return { href: form('problem.yml', rest), short: false }
}

/** About something that would make the game better */
export const ideaLinkOf = (about: { page: string; version: string }) => form('idea.yml', about)

/** About words that could be better */
export const wordsLinkOf = (about: { language: string; page: string; version: string }) =>
  form('words.yml', about)

/** The commit that the page comes from, as it stands in the head of the page. Pages and their
 * files arrive together, so this holds for pages out of a cache as well. */
export const versionOf = (page: Document): string =>
  page.querySelector<HTMLMetaElement>('meta[name="commit"]')?.content ?? 'unknown'

/** What the game runs on. */
export function setupOf(language: string): string {
  const { innerWidth, innerHeight, devicePixelRatio } = window
  return [
    language,
    `${innerWidth} × ${innerHeight} at ${Math.round(devicePixelRatio * 100) / 100}`,
    navigator.userAgent,
  ].join(', ')
}

/** The save, which is most telling when the game no longer runs. */
export async function saveOf(phase: Phase): Promise<string> {
  if (phase.name === 'playing') return engine.exportSave().catch(() => '')
  if (phase.name === 'elsewhere' || phase.name === 'loading') return ''
  if (phase.name === 'unreadable') return phase.text
  let storage: Storage | undefined
  try {
    storage = await Storage.open()
    const kept = await storage.read('current')
    return kept ? await pack(kept) : ''
  } catch {
    return ''
  } finally {
    storage?.close()
  }
}
