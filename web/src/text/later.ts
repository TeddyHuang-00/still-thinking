import type { Later } from './en-later'
import { live } from './live.svelte'

/** The words for later pages. They are there once `speech.need('later')` is done. */
export const [later, setLater] = live<Later>()
