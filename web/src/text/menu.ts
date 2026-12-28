import type { MenuWords } from './en-menu'

/** The words of the menu. They are there once `speech.need('menu')` is done. */
export let menuWords: MenuWords

export function setMenuWords(words: MenuWords) {
  menuWords = words
}
