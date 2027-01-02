/** The keyboard layout is shared by the handlers, the lessons and the Keys tab. */
import { canBoost, games, guests, type Play } from '../engine/games'
import type { Direction, Upgrade, View } from '../engine/protocol'
import { gameOf } from './shop'

export type Pairs = View['controls']['bindings']
export type Layout = ReadonlyMap<string, string>

export interface Slot {
  /** Stable name in the save. Different keys may perform the same action. */
  id: string
  initial: string
  action: string
}

const slot = <Id extends string>(id: Id, initial: string, action: string = id) => ({
  id,
  initial,
  action,
})
export const everywhere = [
  slot('help', '?'),
  slot('previous', '['),
  slot('next', ']'),
  slot('sound', 'm'),
]

export const directions: Direction[] = ['left', 'down', 'up', 'right']
export const isDirection = (action?: string): action is Direction =>
  directions.some((d) => d === action)

export const arrows = directions.map((d) => slot(d, 'arrow' + d))
export const alternate = directions.map((d) => slot('alt.' + d, '', d))
export const steering = directions.map((d, i) => slot('steer.' + d, 'aswd'[i]!, d))

export const vim: Pairs = [
  ...alternate.map(({ id }, i): [string, string] => [id, 'hjkl'[i]!]),
  ['mergeHammer', 'b'],
  ['lifeMemory', 'r'],
]

const toolKeys = {
  minesBlast: 'b',
  mergeUndo: 'u',
  mergeHammer: 'h',
  towerUndo: 'u',
  surge: 'c',
  sudokuMarks: 'x',
  sudokuStamp: 's',
  pipesTurn: 'q',
  pipesRubber: 'r',
  nonogramRoller: 'r',
  arrowsForce: 'r',
  passwordFill: 'f',
  reversiUndo: 'u',
  lifeMemory: 'l',
} as const satisfies Partial<Record<Upgrade, string>>

export const usedOn = (game: Play, tool: Upgrade) =>
  tool === 'surge' ? canBoost(game) : gameOf(tool) === game

const tools = (Object.keys(toolKeys) as (keyof typeof toolKeys)[]).map((name) =>
  slot(name, toolKeys[name]),
)

const single = { play: 'enter', flag: 'f', new: 'n', cross: 'x', pause: ' ', run: 's' }
export type Group = keyof typeof single | 'digits' | 'move' | 'steer' | 'across' | 'remove'

/** In the order of the corresponding translated lesson. */
export const groups: Record<Play, Group[]> = {
  mines: ['move', 'play', 'flag', 'new'],
  merge: ['steer', 'new'],
  tower: ['digits', 'new'],
  snake: ['steer', 'pause', 'new'],
  sudoku: ['move', 'digits', 'new'],
  pipes: ['move', 'play', 'new'],
  nonogram: ['move', 'play', 'cross', 'new'],
  arrows: ['move', 'play', 'new'],
  password: ['digits', 'across', 'play', 'remove', 'new'],
  reversi: ['move', 'play', 'new'],
  life: ['move', 'digits', 'play', 'run'],
}

export function groupSlots(game: Play, group: Group): Slot[] {
  const local = (action: string, key: string) => slot(`${game}.${action}`, key, action)
  switch (group) {
    case 'digits': {
      const length = game === 'tower' ? 4 : game === 'sudoku' ? 9 : games.length
      return Array.from({ length }, (_, i) => local(String(i + 1), String(i + 1)))
    }
    case 'move':
      return [...arrows, ...alternate]
    case 'steer':
      return [...arrows, ...alternate, ...steering]
    case 'across':
      return [...arrows, ...alternate].filter(
        ({ action }) => action === 'left' || action === 'right',
      )
    case 'remove':
      return [local('remove', 'backspace'), slot('password.delete', 'delete', 'remove')]
    default:
      return [local(group, single[group])]
  }
}

/** Check all the keys that can coexist, even before a tool or a larger board is unlocked. */
const allGames = [...games, ...guests]
const boards = allGames.map((game) => [
  ...everywhere,
  ...groups[game].flatMap((group) => groupSlots(game, group)),
  ...tools.filter(({ id }) => usedOn(game, id as Upgrade)),
])
const slots = new Map(boards.flat().map((s) => [s.id, s]))
export const byId = (id: string) => slots.get(id)

export const controlsFor = (game?: Play) => (game ? boards[allGames.indexOf(game)]! : everywhere)

export const assigned = (layout: Layout, s: Slot) => layout.get(s.id) ?? s.initial

export function lookup(layout: Layout, key: string, game?: Play) {
  if (!key) return
  return controlsFor(game).find((s) => assigned(layout, s) === key)?.action
}

export function conflict(layout: Layout, id: string, key: string) {
  if (!key) return
  for (const board of boards) {
    if (!board.some((s) => s.id === id)) continue
    const taken = board.find((s) => s.id !== id && assigned(layout, s) === key)
    if (taken) return taken
  }
}

/** Keep typing, shell focus, dialog dismissal and native controls available. */
export function allowed(s: Slot, key: string) {
  return (
    key === s.initial ||
    !key ||
    /^arrow(left|right|up|down)$/.test(key) ||
    (/^[^\s/`\p{C}]$/u.test(key) && key === key.toLowerCase())
  )
}

const symbols: Record<string, string> = {
  arrowleft: '←',
  arrowright: '→',
  arrowup: '↑',
  arrowdown: '↓',
  backspace: '⌫',
  delete: '⌦',
  enter: '↵',
  ' ': '␣',
}

export const label = (key: string) => symbols[key] ?? key.toUpperCase()

export function edit(pairs: Pairs, id: string, key: string): Pairs {
  const next = pairs.filter(([name]) => name !== id)
  if (slots.get(id)?.initial !== key) next.push([id, key])
  return next
}

/** Offer swaps only when both shortcuts still work, including on locked boards. */
export function swap(layout: Layout, first: Slot, second: Slot) {
  const a = assigned(layout, first)
  const b = assigned(layout, second)
  if (!a || !b || !allowed(first, b) || !allowed(second, a)) return
  const next = edit(edit([...layout], first.id, b), second.id, a)
  if (decode(next).size === next.length) return next
}

/** An unknown command from another build shouldn't break a whole save. */
export function decode(pairs: Pairs): Layout {
  const layout = new Map<string, string>()
  for (const [id, key] of pairs) {
    const s = slots.get(id)
    if (s && allowed(s, key) && key !== s.initial) layout.set(id, key)
  }
  // Validate the final result, so that swaps survive an import.
  for (const [id, key] of layout) {
    if (conflict(layout, id, key)) return new Map()
  }
  return layout
}
