import type { Component } from 'svelte'
import { speech } from './text/speech.svelte'
import { needIcons } from './ui/icons'
import { isGame, type PageId } from './engine/games'

/** The pages that nobody needs in the first minutes, so that the game starts quickly. */
const later = {
  merge: () => import('./games/merge/Merge.svelte'),
  tower: () => import('./games/tower/Tower.svelte'),
  snake: () => import('./games/snake/Snake.svelte'),
  sudoku: () => import('./games/sudoku/Sudoku.svelte'),
  pipes: () => import('./games/pipes/Pipes.svelte'),
  nonogram: () => import('./games/nonogram/Nonogram.svelte'),
  arrows: () => import('./games/arrows/Arrows.svelte'),
  password: () => import('./games/password/Password.svelte'),
  reversi: () => import('./games/reversi/Reversi.svelte'),
  life: () => import('./games/life/Life.svelte'),
  progress: () => import('./ui/Progress.svelte'),
} satisfies Record<Exclude<PageId, 'mines'>, () => Promise<{ default: Component }>>

const loaded = new Map<PageId, Promise<Component>>()

/** Fetches a page once. It is tried again after a failure. */
export function load(page: keyof typeof later): Promise<Component> {
  const before = loaded.get(page)
  if (before) return before
  const loading = Promise.all([
    later[page](),
    speech.need('later'),
    // Standard boards load their shops independently and can play without one.
    !isGame(page) && speech.need('upgrades'),
    needIcons(),
  ]).then(([module]) => module.default)
  loaded.set(page, loading)
  loading.catch(() => loaded.delete(page))
  return loading
}
