/** Notices what the engine can't: how the player behaves around the game. */
import { engine } from '../engine/client.svelte'
import type { Feat } from '../engine/protocol'
import { defaultTheme } from '../themes'
import { appearance } from '../themes/appearance.svelte'
import { keyName } from './keys'

const WAYS = [
  'arrowup',
  'arrowup',
  'arrowdown',
  'arrowdown',
  'arrowleft',
  'arrowright',
  'arrowleft',
  'arrowright',
]

const CODES: [Feat, string[]][] = [
  ['konami', [...WAYS, 'b', 'a']],
  // Fingers have no letters.
  ['konami', [...WAYS, 'tap', 'tap']],
  ['quitVim', [':', 'q']],
]

const LONGEST = 10
/** How far a finger may slip and still tap, in pixels. */
const SLIP = 24
const SMALL_HOURS = [3, 4]
const FRIDAY = 5

/** The codes that some keys end with. */
export function entered(keys: string[]): Feat[] {
  return CODES.filter(([, code]) => code.join(' ') === keys.slice(-code.length).join(' ')).map(
    ([feat]) => feat,
  )
}

/** What a finger did that has moved so far, in the words for keys. */
export function gesture(x: number, y: number): string {
  if (Math.hypot(x, y) < SLIP) return 'tap'
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'arrowleft' : 'arrowright'
  return y < 0 ? 'arrowup' : 'arrowdown'
}

let keys: string[] = []

function add(key: string) {
  keys = [...keys, key].slice(-LONGEST)
  for (const feat of entered(keys)) engine.achieve(feat)
}

/** Follows what is typed anywhere but in a field. */
export function listen(event: KeyboardEvent) {
  const { key, target, repeat, isComposing } = event
  const typing = (target as Element).closest?.('input[type="text"], textarea')
  if (typing || repeat || isComposing || key === 'Shift') return
  add(keyName(event))
}

/** Where the only finger went down. */
let from: Touch | undefined

export function touch({ touches }: TouchEvent) {
  from = touches.length === 1 ? touches[0] : undefined
}

/** Follows swipes and taps anywhere. */
export function lift({ changedTouches: [to] }: TouchEvent) {
  if (from && to) add(gesture(to.clientX - from.clientX, to.clientY - from.clientY))
  from = undefined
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
