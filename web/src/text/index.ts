import { en, type Text } from './en'

/**
 * The words in use. Another language replaces them, so read them only while drawing.
 * See `speech.svelte.ts`.
 */
export let text: Text = en

export function setText(words: Text) {
  text = words
}
