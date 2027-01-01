import { engine } from '../engine/client.svelte'
import type { Play } from '../engine/games'
import type { Direction, Upgrade } from '../engine/protocol'
import { text } from '../text'
import { later } from '../text/later'
import { played } from './shop'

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

/** The tools for a game that the player has now. */
export const toolsOf = (game: Play): Upgrade[] =>
  (engine.offers ?? [])
    .filter(({ upgrade, level }) => level > 0 && played[upgrade] === game)
    .map(({ upgrade }) => upgrade)
    .filter((upgrade) => text.shop.upgrades[upgrade].tip)

/** How a game is played. Those after the first need the words for later pages. */
export const howTo = (game: Play) => (game === 'mines' ? text.howTo.mines : later.howTo[game])

/** Every key that does something in a game, and what that is. */
export function keysOf(game: Play): [press: string, does: string][] {
  const tools = toolsOf(game).flatMap((upgrade): [string, string][] => {
    const { name, key } = text.shop.upgrades[upgrade]
    return key ? [[key, name]] : []
  })
  return [...howTo(game).keys, ...tools]
}

/**
 * The key of a shortcut, in lower case. Nothing if the player is typing, reads
 * a dialog, or means a shortcut of the browser.
 */
export function shortcut(event: KeyboardEvent): string | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const typing = (event.target as Element).closest?.('input[type="text"], textarea')
  if (typing || document.querySelector('dialog[open]')) return
  const key = event.key.toLowerCase()
  // A held key must not replace several boards or pay for another run.
  if (event.repeat && key === 'n') return
  return key
}
