import english, { type Text } from './en'
import { live } from './live.svelte'

/** The words in use. See `speech.svelte.ts`. */
export const [text, setText] = live<Text>(english)
