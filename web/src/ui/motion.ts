import { cubicOut, quintOut } from 'svelte/easing'
import { prefersReducedMotion } from 'svelte/motion'
import type { TransitionConfig } from 'svelte/transition'

const scaled = (t: number, from: number) =>
  prefersReducedMotion.current ? '' : `scale: ${from + (1 - from) * t};`

/** For something new that was just earned or bought. */
export const arrive = (): TransitionConfig => ({
  duration: 260,
  easing: quintOut,
  css: (t) => `opacity: ${t}; ${scaled(t, 0.85)}`,
})

/** For what is taken away, unless it is `hidden` already. */
export const crumble = (_: Element, { hidden = false } = {}): TransitionConfig => ({
  duration: hidden ? 0 : 200,
  easing: cubicOut,
  css: (t) => `opacity: ${t}; ${scaled(t, 0.75)}`,
})
