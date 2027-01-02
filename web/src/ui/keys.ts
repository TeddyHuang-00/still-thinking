import { engine } from '../engine/client.svelte'
import { canBoost, type Play } from '../engine/games'
import type { Direction, Upgrade } from '../engine/protocol'
import { text } from '../text'
import { later } from '../text/later'
import { gameOf } from './shop'

/** Keys that steer, in the lower case that `shortcut` returns. */
export const directions: Record<string, Direction> = {
  arrowleft: 'left',
  arrowright: 'right',
  arrowup: 'up',
  arrowdown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
}

/** One binding per tool. The handlers and the labels both use these. */
export const toolKeys = {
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

const usedOn = (game: Play, tool: Upgrade) =>
  tool === 'surge' ? canBoost(game) : gameOf(tool) === game

export function keyOf(game: Play, tool: Upgrade) {
  if (!usedOn(game, tool) || !(tool in toolKeys)) return
  return toolKeys[tool as keyof typeof toolKeys].toUpperCase()
}

/** The tools for a game that the player has now. */
export const toolsOf = (game: Play): Upgrade[] =>
  (engine.offers ?? [])
    .filter(({ upgrade, level }) => level > 0 && usedOn(game, upgrade))
    .map(({ upgrade }) => upgrade)
    .filter((upgrade) => text.shop.upgrades[upgrade].tip)

/** A board may still have three pegs even if the next one will have four. */
function digits(game: Play): string {
  const range = (n: number) => (n > 1 ? `1–${n}` : '1')
  switch (game) {
    case 'tower':
      return engine.tower!.board.pegs.map((_, i) => i + 1).join(' ')
    case 'sudoku':
      return range(engine.sudoku!.side)
    case 'password':
      return range(engine.password!.choices.length)
    case 'life':
      return range(engine.life!.games.length)
    default:
      throw new Error(`No digit shortcuts for ${game}`)
  }
}

/** Endless games award wins without stopping the board. */
function goal(game: Play) {
  if (game === 'merge') return 2 ** engine.merge!.board.firstWin
  if (game === 'snake') return engine.snake!.board.winEvery
  throw new Error(`No win threshold for ${game}`)
}

/** How a game is played, including the controls of the board that's open. */
export function howTo(game: Play) {
  const lesson = game === 'mines' ? text.howTo.mines : later.howTo[game]
  const keys = lesson.keys.map(([key, does]): [string, string] => [
    key === 'digits' ? digits(game) : key,
    does,
  ])
  const [first, second, last] = lesson.cards
  const cards = [first, second, typeof last === 'string' ? last : last(goal(game))]
  return { ...lesson, cards, keys }
}

/** Every key that does something in a game, and what that is. */
export function keysOf(game: Play): [press: string, does: string][] {
  const tools = toolsOf(game).flatMap((upgrade): [string, string][] => {
    const { name } = text.shop.upgrades[upgrade]
    const key = keyOf(game, upgrade)
    return key ? [[key, name]] : []
  })
  return [...howTo(game).keys, ...tools]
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

/**
 * The key of a shortcut, in lower case. Nothing if the player is typing, reads
 * a dialog, or means a shortcut of the browser.
 */
export function shortcut(event: KeyboardEvent): string | undefined {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
  const typing = (event.target as Element).closest?.('input[type="text"], textarea')
  if (typing || document.querySelector('dialog[open]')) return
  const key = keyName(event)
  // A held key must not replace several boards or pay for another run.
  if (event.repeat && key === 'n') return
  return key
}
