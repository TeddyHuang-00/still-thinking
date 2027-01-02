/** Turn the same shortcuts used by the board and its lesson into editable rows. */
import { engine } from '../engine/client.svelte'
import { accentOf, games, guests, type Play } from '../engine/games'
import { text } from '../text'
import { menuWords } from '../text/menu'
import { upgrades } from '../text/upgrades'
import {
  alternate,
  arrows,
  byId,
  everywhere,
  groupSlots,
  groups,
  isDirection,
  steering,
  type Layout,
  type Slot,
  vim,
} from './bindings'
import { digits, lessonFor, toolsOf } from './keys'

export interface Row {
  name: string
  slots: Slot[]
  /** Keep localized names such as “Space” when a key has its original assignment. */
  usual?: string[]
  digits?: boolean
}

export interface Section {
  id: string
  name: string
  accent: string
  rows: Row[]
}

function gameRows(game: Play): Row[] {
  const { keys } = lessonFor(game)
  const rows = groups[game].flatMap((group, i): Row[] => {
    if (group === 'move' || group === 'across' || group === 'steer') return []
    const [usual, name] = keys[i]!
    const slots = groupSlots(game, group)
    if (group === 'digits') return [{ name, slots: slots.slice(0, digits(game)), digits: true }]
    return [{ name, slots, usual: usual.split(' / ') }]
  })
  for (const upgrade of toolsOf(game)) {
    const key = byId(upgrade)
    if (key) rows.push({ name: upgrades[upgrade].name, slots: [key] })
  }
  return rows
}

export function sections(): Section[] {
  const words = menuWords.bindings
  const held = [...games, ...guests].filter((game) => engine.isOpen(game))
  const move: Row[] = [
    { name: words.main, slots: arrows },
    { name: words.extra, slots: alternate },
  ]
  const steer = held.filter((game) => game === 'merge' || game === 'snake')
  if (steer.length)
    move.push({ name: steer.map((game) => text.games[game]).join(' · '), slots: steering })
  return [
    { id: 'move', name: words.movement, accent: 'var(--text)', rows: move },
    {
      id: 'all',
      name: words.anywhere,
      accent: 'var(--text)',
      rows: everywhere.map((key) => ({
        name: words[key.id],
        slots: [key],
      })),
    },
    ...held.map((id) => ({ id, name: text.games[id], accent: accentOf(id), rows: gameRows(id) })),
  ]
}

export function actionName(row: Row, slot: Slot) {
  if (isDirection(slot.action)) return row.name + ' · ' + menuWords.bindings[slot.action]
  if (row.digits) return row.name + ' ' + slot.action
  return row.name
}

/** Conflicts can come from games or tools that are still locked. Keep their names secret. */
export function takenBy(visible: Section[], slot: Slot) {
  for (const section of visible) {
    const row = section.rows.find(({ slots }) => slots.some(({ id }) => id === slot.id))
    if (row) return section.name + ' · ' + actionName(row, slot)
  }
  return menuWords.bindings.other
}

export function preset(layout: Layout) {
  if (!layout.size) return 'standard'
  if (layout.size === vim.length && vim.every(([id, key]) => layout.get(id) === key)) return 'vim'
  return 'custom'
}
