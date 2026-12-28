import type { ShellWords } from './en-shell'
import { live } from './live.svelte'

/** What a command line says. Here only once a theme with one is in use. */
export const [shellWords, setShellWords] = live<ShellWords>()
