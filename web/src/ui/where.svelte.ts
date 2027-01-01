import type { Attachment } from 'svelte/attachments'
import { SvelteMap } from 'svelte/reactivity'
import type { Upgrade } from '../engine/protocol'

/** Where one thing is, for somebody who looks at another one. */
export type Place = 'above' | 'below' | 'left' | 'right' | 'near'

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>

/** What is in the same column is above or below, and the rest is at one side. */
export function seenFrom(here: Box, there?: Box): Place {
  // It is on another page, or in a part of this one that is closed.
  if (!there || there.right <= there.left) return 'near'
  if (there.right <= here.left) return 'left'
  if (there.left >= here.right) return 'right'
  if (there.bottom <= here.top) return 'above'
  if (there.top >= here.bottom) return 'below'
  return 'near'
}

/** Only offer a shortcut once the shop and the actual price are mounted. */
export const firstUpgrade = $state<{ button?: HTMLButtonElement }>({})

export const suggest: Attachment<HTMLButtonElement> = (button) => {
  firstUpgrade.button = button
  return () => {
    if (firstUpgrade.button === button) firstUpgrade.button = undefined
  }
}

/** What tools have brought to the page, so that their tips can say where it is. */
export const brought = new SvelteMap<Upgrade, Element>()

/** Marks what a tool has brought. */
export const from =
  (tool?: Upgrade): Attachment =>
  (element) => {
    if (!tool) return
    brought.set(tool, element)
    return () => {
      if (brought.get(tool) === element) brought.delete(tool)
    }
  }
