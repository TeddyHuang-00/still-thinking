import { expect, test } from 'vitest'
import type { Part } from '../ui/reached'
import { toldTo, type Item, type News } from './news'

const item = (heading: string, parts: Pick<Item, 'about' | 'until'>) =>
  ({ ...parts, words: { en: { heading, body: '' } } }) as Item

const news = (...items: Item[]) => ({ items }) as News

const told = (parts: Part[], ...all: News[]) =>
  toldTo(new Set(parts), all).map(({ items }) => items.map(({ words }) => words.en.heading))

test('a player who isn’t there yet gets a hint, and one who is gets the news', () => {
  const hint = item('hint', { until: 'password' })
  const secret = item('secret', { about: 'password' })
  const all = news(hint, secret, item('open', {}))
  expect(told([], all)).toEqual([['hint', 'open']])
  expect(told(['password'], all)).toEqual([['secret', 'open']])
})

test('a version that has nothing for a player isn’t mentioned', () => {
  const secret = news(item('secret', { about: 'life' }))
  const open = news(item('open', {}))
  expect(told(['password'], secret, open)).toEqual([['open']])
})
