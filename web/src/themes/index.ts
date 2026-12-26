import type { Theme } from './types'

/**
 * Every theme, loaded only when used. To add one, copy the `book` folder and
 * list it here.
 */
export const themes: Record<string, () => Promise<Theme>> = {
  book: () => import('./book').then((module) => module.default),
  plain: () => import('./plain').then((module) => module.default),
}

export const defaultTheme = 'book'
