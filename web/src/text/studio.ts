import type { StudioWords } from './en/studio'
import { live } from './live.svelte'

/** What is said around a host. The words are there once `speech.need('studio')` is done. */
export const [studio, setStudio] = live<StudioWords>()
