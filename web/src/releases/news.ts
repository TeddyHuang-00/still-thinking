import type { Component } from 'svelte'
import type { Language } from '../text/speech.svelte'
import type { Offered } from '../themes'
import type { Part } from '../ui/reached'

/** One new thing that the player can do. */
export interface Item {
  /** Kept from players who haven't come across this part of the game. */
  about?: Part
  /** Kept from players who have come across this part, so they know better. */
  until?: Part
  /** Shows it at a glance. */
  Picture: Component
  /** The theme that the player may try at once. */
  theme?: Offered
  words: Record<Language, { heading: string; body: string }>
}

export interface News {
  /** What this update goes by. It should give nothing away. */
  name: Record<Language, string>
  /** The day on which it went out, such as `2027-01-31`. */
  date: string
  items: Item[]
}

const files = import.meta.glob<{ default: News }>('./*/news.ts')

const versions = Object.keys(files)
  .map((path) => Number(path.split('/')[1]))
  .sort((a, b) => b - a)

/** The last version that has news. */
export const latest = versions[0]!

/** What came with that one. */
export const newest = async (): Promise<News> => (await files[`./${latest}/news.ts`]!()).default

/** The news of every version after this one, newest first. */
export const newsSince = (version: number): Promise<News[]> =>
  Promise.all(
    versions
      .filter((each) => each > version)
      .map(async (each) => (await files[`./${each}/news.ts`]!()).default),
  )

/** What a player who has come across some parts of the game may know. */
export const toldTo = (parts: ReadonlySet<Part>, news: News[]): News[] =>
  news
    .map((each) => ({
      ...each,
      items: each.items.filter(
        ({ about, until }) => (!about || parts.has(about)) && !(until && parts.has(until)),
      ),
    }))
    .filter(({ items }) => items.length > 0)
