import type { TaleWords } from './en/tale'
import { live } from './live.svelte'

/** What stands around a story. The words are there once `speech.need('tale')` is done. */
export const [tale, setTale] = live<TaleWords>()
