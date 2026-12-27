import type { ShellWords } from './en-shell'

/** What a command line says. Here only once a theme with one is in use. */
export let shellWords: ShellWords

export function setShellWords(words: ShellWords) {
  shellWords = words
}
