import { speech, withMenu } from '../text/speech.svelte'
import type { Theme } from './types'

/** A theme with a command line, which has to know its words. */
const withShell = <Module extends { default: Theme }>(theme: Promise<Module>) =>
  Promise.all([
    theme,
    speech.need('shell'),
    speech.need('upgrades'),
    speech.need('later'),
    speech.need('menu'),
  ]).then(([module]) => module.default)

/**
 * Every theme, loaded only when used. To add one, copy the `book` folder, list it here,
 * and name it and its options among the words of the menu.
 */
export const themes = {
  book: () => import('./book').then((module) => module.default),
  terminal: () => withShell(import('./terminal')),
  crt: () => withShell(import('./crt')),
  editor: () => withShell(import('./editor')),
  research: () => withMenu(import('./research')).then((module) => module.default),
  garden: () => import('./garden').then((module) => module.default),
  toybox: () => import('./toybox').then((module) => module.default),
  film: () => import('./film').then((module) => module.default),
  stream: () =>
    Promise.all([
      import('./stream'),
      speech.need('studio'),
      speech.need('upgrades'),
      speech.need('menu'),
    ]).then(([module]) => module.default),
  novel: () =>
    Promise.all([import('./novel'), speech.need('tale'), speech.need('menu')]).then(
      ([module]) => module.default,
    ),
  plain: () => import('./plain').then((module) => module.default),
} satisfies Record<string, () => Promise<Theme>>

export type ThemeId = keyof typeof themes

/** Those that players can choose. The others are for tests. */
export const offered = [
  'book',
  'terminal',
  'crt',
  'editor',
  'research',
  'garden',
  'toybox',
  'film',
  'stream',
  'novel',
] as const satisfies ThemeId[]

export type Offered = (typeof offered)[number]

/** Another one every time the page loads. */
export const RANDOM = 'random'

export type Choice = Offered | typeof RANDOM

export const defaultTheme: ThemeId = 'book'

export const isTheme = (id: string | null): id is ThemeId =>
  id !== null && Object.hasOwn(themes, id)
