/** Leads to a form about a problem that is filled in as far as the game can. */
import { engine, type Phase } from '../engine/client.svelte'
import { pack } from '../engine/pack'
import { Storage } from '../engine/storage'

export const SOURCE = 'https://github.com/TeddyHuang-00/still-thinking'

/** Servers refuse longer addresses. */
const LONGEST = 7800

export interface Report {
  page: string
  setup: string
  save: string
}

/** The names are those of the fields in `.github/ISSUE_TEMPLATE/problem.yml`. */
export function linkOf({ page, setup, save }: Report): { href: string; short: boolean } {
  const link = (save: string) => {
    const fields = new URLSearchParams({ template: 'problem.yml', page, setup, save })
    return `${SOURCE}/issues/new?${fields}`
  }
  const full = link(save)
  return full.length <= LONGEST ? { href: full, short: true } : { href: link(''), short: false }
}

/** What the game runs on. */
export function setupOf(language: string): string {
  const { innerWidth, innerHeight, devicePixelRatio } = window
  return [
    __BUILD__,
    language,
    `${innerWidth} × ${innerHeight} at ${Math.round(devicePixelRatio * 100) / 100}`,
    navigator.userAgent,
  ].join(', ')
}

/** The save, which is most telling when the game no longer runs. */
export async function saveOf(phase: Phase): Promise<string> {
  if (phase.name === 'playing') return engine.exportSave()
  if (phase.name === 'unreadable') return phase.text
  try {
    const kept = await (await Storage.open()).read('current')
    return kept ? await pack(kept) : ''
  } catch {
    return ''
  }
}
