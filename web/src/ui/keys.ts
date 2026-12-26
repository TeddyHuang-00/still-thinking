import type { Direction } from '../engine/protocol'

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

/**
 * The key of a shortcut, in lower case. Nothing if the player is typing, reads
 * a dialog, or means a shortcut of the browser.
 */
export function shortcut(event: KeyboardEvent): string | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const typing = (event.target as Element).closest?.('input[type="text"], textarea')
  if (typing || document.querySelector('dialog[open]')) return
  return event.key.toLowerCase()
}
