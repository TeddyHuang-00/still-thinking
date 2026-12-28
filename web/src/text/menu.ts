import type { MenuWords } from './en-menu'
import { live } from './live.svelte'

/** The words of the menu. They are there once `speech.need('menu')` is done. */
export const [menuWords, setMenuWords] = live<MenuWords>()
