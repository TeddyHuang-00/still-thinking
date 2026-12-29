import type { Palette } from './types'

/** Something that players may change about a theme. `usual` is for those who haven't. */
export type Option = {
  /** Left out where it would change nothing. */
  offered?: (palette: Palette) => boolean
} & (
  | { is: 'switch'; usual: () => boolean }
  /** From 0 to 1. */
  | { is: 'amount'; usual: () => number }
  | {
      is: 'choice'
      of: readonly string[]
      usual: () => string
      /** Files with a small picture of each, which say more than names. */
      pictures?: (one: string) => string
      /** Who made the pictures and on what terms, with a file of the repository about it. */
      credit?: { names: string; file: string }
    }
)

export type Value = boolean | number | string

/** Whether something that was kept in the browser is still an answer. */
export function fits(option: Option, value: unknown): value is Value {
  if (option.is === 'switch') return typeof value === 'boolean'
  if (option.is === 'amount') return typeof value === 'number' && value >= 0 && value <= 1
  return typeof value === 'string' && option.of.includes(value)
}

/**
 * What the styles of a theme see: `data-<id>` on the root element for what is one or the
 * other, and the variable `--theme-<id>` for an amount.
 */
export function marks(options: Record<string, Option>, value: (id: string) => Value) {
  const data: Record<string, string> = {}
  const variables: Record<string, string> = {}
  for (const [id, { is }] of Object.entries(options)) {
    const now = value(id)
    if (is === 'amount') variables[`--theme-${id}`] = String(now)
    else data[id] = is === 'choice' ? String(now) : now ? 'on' : 'off'
  }
  return { data, variables }
}

/** The shapes that a cursor can have, for themes with a command line. */
export const cursor: Option = {
  is: 'choice',
  of: ['block', 'bar', 'underscore'],
  usual: () => 'block',
  offered: () => CSS.supports('caret-shape', 'block'),
}
