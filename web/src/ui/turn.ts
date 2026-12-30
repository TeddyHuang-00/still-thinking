import { tick } from 'svelte'
import { prefersReducedMotion } from 'svelte/motion'
import type { PageId, Play } from '../engine/games'
import { load } from '../pages'

/** Turns to another page, for whatever isn't part of the navigation. */
export const pager = { turnTo: (_: PageId) => {} }

const NAME = 'board'

/** The board in the middle of the desk that is open. */
export const boardHere = () => document.querySelector<HTMLElement>('.desk .board') ?? undefined

/**
 * Turns to the desk of a game, whose board grows out of a small one or shrinks back into
 * it. What is around them just changes.
 */
export async function visit(page: Play, from?: HTMLElement, to = boardHere) {
  if (page !== 'mines') await load(page).catch(() => {})
  if (!from || !document.startViewTransition || prefersReducedMotion.current) {
    return pager.turnTo(page)
  }
  const root = document.documentElement
  root.classList.add('visiting')
  from.style.viewTransitionName = NAME
  let there: HTMLElement | undefined
  const moving = document.startViewTransition(async () => {
    from.style.viewTransitionName = ''
    pager.turnTo(page)
    await tick()
    await tick()
    there = to()
    if (there) there.style.viewTransitionName = NAME
  })
  await moving.finished.catch(() => {})
  if (there) there.style.viewTransitionName = ''
  root.classList.remove('visiting')
}
