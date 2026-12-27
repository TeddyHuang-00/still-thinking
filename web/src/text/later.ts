import type { Later } from './en-later'

/** The words for later pages. They are there once `speech.need('later')` is done. */
export let later: Later

export function setLater(words: Later) {
  later = words
}
