import type { Language } from '../text/speech.svelte'
import type { HostId } from './hosts'
import type { Moment } from './moments'
import type { Face } from './pkg/puppet'

/** What somebody says, and with which face. */
export type Line = [face: Face, words: string]
/** What a host says in one language. */
export type Lines = Record<Moment, Line[]>

const files = import.meta.glob<Lines>('./lines/*/*.ts', { import: 'default' })

/** Fetches what a host says. Until somebody has translated it, English has to do. */
export const linesOf = (host: HostId, language: Language): Promise<Lines> =>
  (files[`./lines/${language}/${host}.ts`] ?? files[`./lines/en/${host}.ts`]!)()
