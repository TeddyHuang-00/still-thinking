import { engine } from '../engine/client.svelte'
import type { Play } from '../engine/games'
import type { Upgrade } from '../engine/protocol'
import { text } from '../text'
import { upgrades, upgradesReady } from '../text/upgrades'
import { later } from '../text/later'
import { paused } from './assistance'
import {
  assigned,
  byId,
  decode,
  groups,
  groupSlots,
  label,
  lookup,
  usedOn,
  type Group,
  type Layout,
  type Pairs,
} from './bindings'

let previous: Pairs | undefined
let layout: Layout = new Map()

/** The worker sends a fresh array only when a setting changes. */
export function currentBindings() {
  const pairs = engine.bindings
  if (previous !== pairs) {
    previous = pairs
    layout = decode(pairs ?? [])
  }
  return layout
}

export function keyOf(game: Play, tool: Upgrade) {
  const slot = byId(tool)
  if (!slot || !usedOn(game, tool) || paused(tool)) return
  return label(assigned(currentBindings(), slot)) || undefined
}

/** The tools for a game that the player has now. */
export const toolsOf = (game: Play): Upgrade[] =>
  (upgradesReady() ? (engine.offers ?? []) : [])
    .filter(({ upgrade, level }) => level > 0 && usedOn(game, upgrade))
    .map(({ upgrade }) => upgrade)
    .filter((upgrade) => upgrades[upgrade].tip && !paused(upgrade))

/** A board may still have three pegs even if the next one will have four. */
export function digits(game: Play): number {
  switch (game) {
    case 'tower':
      return engine.tower!.board.pegs.length
    case 'sudoku':
      return engine.sudoku!.side
    case 'password':
      return engine.password!.choices.length
    case 'life':
      return engine.life!.games.length
    default:
      throw new Error(`No digit shortcuts for ${game}`)
  }
}

/** Use the translated key names whenever the usual controls still apply. */
export function presses(game: Play, group: Group, usual: string, map: Layout) {
  const slots = groupSlots(game, group)
  if (group === 'digits') {
    const count = digits(game)
    const used = slots.slice(0, count)
    if (game !== 'tower' && count > 1 && used.every((s) => !map.has(s.id))) return `1–${count}`
    return used
      .map((s) => {
        const shown = label(assigned(map, s))
        return shown && map.has(s.id) ? `${s.action}=${shown}` : shown
      })
      .filter(Boolean)
      .join(' ')
  }
  if (slots.every((s) => !map.has(s.id))) return usual
  if (group === 'move' || group === 'steer' || group === 'across') {
    const size = group === 'across' ? 2 : 4
    const sets: string[] = []
    for (let i = 0; i < slots.length; i += size) {
      const row = slots.slice(i, i + size)
      const keys = row.map((s) => label(assigned(map, s)))
      if (keys.every((k) => !k)) continue
      if (row.every((s) => !map.has(s.id))) {
        sets.push(i === 0 ? (size === 2 ? '←→' : '←↑↓→') : 'WASD')
      } else if (keys.join('') === (size === 2 ? 'HL' : 'HJKL')) {
        sets.push(keys.join(''))
      } else {
        sets.push(
          row
            .flatMap((s, at) => (keys[at] ? [`${label('arrow' + s.action)}=${keys[at]}`] : []))
            .join(' '),
        )
      }
    }
    return sets.join(' / ')
  }
  return slots
    .map((s) => label(assigned(map, s)))
    .filter(Boolean)
    .join(' / ')
}

/** Endless games award wins without stopping the board. */
function goal(game: Play) {
  if (game === 'merge') return 2 ** engine.merge!.board.firstWin
  if (game === 'snake') return engine.snake!.board.winEvery
  throw new Error(`No win threshold for ${game}`)
}

export function lessonFor(game: Play) {
  return game === 'mines' ? text.howTo.mines : later.howTo[game]
}

/** How a game is played, including the controls of the board that's open. */
export function howTo(game: Play) {
  const lesson = lessonFor(game)
  const map = currentBindings()
  const keys = lesson.keys.flatMap(([key, does], i): [string, string][] => {
    const shown = presses(game, groups[game][i]!, key, map)
    return shown ? [[shown, does]] : []
  })
  const [first, second, last] = lesson.cards
  const cards = [first, second, typeof last === 'string' ? last : last(goal(game))]
  return { ...lesson, cards, keys }
}

/** Keep Latin shortcuts layout-aware, including AZERTY. On a Cyrillic layout
 * the Latin letters in the help are on the same physical keys. */
export function keyName({ key, code }: KeyboardEvent) {
  if (/^[а-яё]$/i.test(key)) {
    if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase()
    if (code === 'BracketLeft') return '['
    if (code === 'BracketRight') return ']'
    if (code === 'Backquote') return '`'
  }
  return key.toLowerCase()
}

/** Ignore the keyboard while someone is typing or a dialog is open. */
export function keystroke(event: KeyboardEvent) {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  const target = event.target as HTMLElement
  if (
    target.isContentEditable ||
    target.closest?.('textarea,select,input:not([type="radio"],[type="checkbox"])')
  )
    return
  if (document.querySelector('dialog[open]')) return
  return keyName(event)
}

/** An action of the current board, or one that works everywhere. */
export function shortcut(event: KeyboardEvent, game?: Play) {
  const key = keystroke(event)
  if (!key || key === 'escape' || key === 'home' || key === 'end') return key
  const action = lookup(currentBindings(), key, game)
  // A held key must not replace several boards or pay for another run.
  if (event.repeat && action === 'new') return
  return action
}

/** Focused squares are real buttons. A custom action should click them once. */
export function gridKey(event: KeyboardEvent, game: Play) {
  const action = shortcut(event, game)
  if (!action && event.key === ' ' && keystroke(event)) return ' '
  if (action === 'play' && event.key !== 'Enter' && event.target instanceof HTMLButtonElement) {
    event.preventDefault()
    if (!event.repeat) event.target.click()
  }
  return action
}
