/** Notices what the engine can't: how the player behaves around the game. */
import { engine } from '../engine/client.svelte'
import type { Feat } from '../engine/protocol'
import { defaultTheme } from '../themes'
import { appearance } from '../themes/appearance.svelte'

const CODES: Partial<Record<Feat, string[]>> = {
  konami: [
    'arrowup',
    'arrowup',
    'arrowdown',
    'arrowdown',
    'arrowleft',
    'arrowright',
    'arrowleft',
    'arrowright',
    'b',
    'a',
  ],
  quitVim: [':', 'q'],
}

const LONGEST = 10
const SMALL_HOURS = [3, 4]
const FRIDAY = 5

/** The codes that some keys end with. */
export function entered(keys: string[]): Feat[] {
  const all = Object.entries(CODES) as [Feat, string[]][]
  return all
    .filter(([, code]) => code.join(' ') === keys.slice(-code.length).join(' '))
    .map(([feat]) => feat)
}

let keys: string[] = []

/** Follows what is typed anywhere but in a field. */
export function listen({ key, target, repeat }: KeyboardEvent) {
  const typing = (target as Element).closest?.('input[type="text"], textarea')
  if (typing || repeat || key === 'Shift') return
  keys = [...keys, key.toLowerCase()].slice(-LONGEST)
  for (const feat of entered(keys)) engine.achieve(feat)
}

/** Follows how the page looks. Call from an effect. */
export function admire() {
  if (engine.feats && appearance.theme && appearance.theme.id !== defaultTheme)
    engine.achieve('reskin')
}

/** Follows what comes out of the printer. */
export function print() {
  if (appearance.theme?.id === defaultTheme) engine.achieve('paperJam')
}

engine.onact.push((action) => {
  const now = new Date()
  if (SMALL_HOURS.includes(now.getHours())) engine.achieve('insomnia')
  if (action === 'publish' && now.getDay() === FRIDAY) engine.achieve('fridayDeploy')
})
