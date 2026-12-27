import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { duration, amount, setLanguage } from './format'
import { best } from './speech.svelte'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const chinese = ['./zh.ts', './zh-later.ts', './zh-album.ts', '../themes/book/index.ts'].map(read)

test('the game speaks the first language of the device that it knows', () => {
  expect(best(['zh-TW', 'en'])).toBe('zh')
  expect(best(['fr-CA', 'en-GB', 'zh'])).toBe('en')
  expect(best(['fr'])).toBe('en')
  expect(best([])).toBe('en')
})

test('numbers and times are written the way each language does', () => {
  expect([amount(1_234_567), duration(7265)]).toEqual(['1.23M', '2h 1m'])
  setLanguage('zh')
  expect([amount(1_234_567), duration(7265)]).toEqual(['123万', '2小时1分'])
  expect([amount(1e12), amount(1.5e20)]).toEqual(['1.00万亿', '1.50e20'])
  setLanguage('en')
})

test('the font for Chinese headings has every character, so none looks out of place', () => {
  const has = new Set(read('../themes/book/fonts/song.txt'))
  const needed = new Set(chinese.join('').match(/[\u3000-\u9fff\uff00-\uffef]/g))
  const missing = [...needed].filter((character) => !has.has(character))
  expect(missing.join(''), 'run `pnpm fonts`').toBe('')
})

test('Chinese has none of the marks that the Latin fonts would draw too narrow', () => {
  for (const text of chinese.slice(0, 3)) expect(text.match(/[“”‘’…]|——/g)).toBeNull()
})
