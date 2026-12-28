import { flip, type AnimationConfig } from 'svelte/animate'
import { cubicOut, quintOut } from 'svelte/easing'
import { prefersReducedMotion } from 'svelte/motion'
import type { TransitionConfig } from 'svelte/transition'

const scaled = (t: number, from: number) =>
  prefersReducedMotion.current ? '' : `scale: ${from + (1 - from) * t};`

/**
 * For something new that was just earned or bought. Use it on whatever appears
 * because of that, since it leaves alone what a page starts out with.
 */
export const arrive = (_: Element, { from = 0.85 } = {}): TransitionConfig => ({
  duration: 260,
  easing: quintOut,
  css: (t) => `opacity: ${t}; ${scaled(t, from)}`,
})

/** For a row that was just paid for: lights up and fades again. */
export const flash = (_: Element): TransitionConfig => ({
  duration: 450,
  easing: cubicOut,
  css: (t) => `opacity: ${1 - t}`,
})

/** For rows that close up after one of them has gone. */
export const closeUp = (node: Element, places: { from: DOMRect; to: DOMRect }): AnimationConfig =>
  prefersReducedMotion.current
    ? { duration: 0 }
    : flip(node, places, { duration: 200, easing: quintOut })

/** For news that come down from the top of the page, and go back there. */
export const descend = (_: Element): TransitionConfig => ({
  duration: 320,
  easing: quintOut,
  css: (t) =>
    prefersReducedMotion.current
      ? `opacity: ${t}`
      : `opacity: ${t}; translate: 0 calc(${(t - 1) * 60}% * var(--notice-from, 1))`,
})

/** For what is taken away, unless it is `hidden` already. */
export const crumble = (_: Element, { hidden = false } = {}): TransitionConfig => ({
  duration: hidden ? 0 : 200,
  easing: cubicOut,
  css: (t) => `opacity: ${t}; ${scaled(t, 0.75)}`,
})
