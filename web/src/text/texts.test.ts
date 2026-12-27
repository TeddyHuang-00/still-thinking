import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { duration, amount, setLanguage } from './format'
import { best } from './speech.svelte'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const words = ['./zh.ts', './zh-later.ts', './zh-album.ts'].map(read)
const shell = read('./zh-shell.ts')
const news = globSync('src/releases/*/news.ts').map((path) => readFileSync(path, 'utf8'))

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

test.each([
  ['book', [...words, ...news]],
  ['crt', [...words, ...news, shell]],
])('the Chinese font of the %s theme has every character it needs', (theme, texts) => {
  const has = new Set(read(`../themes/${theme}/fonts/chinese.txt`))
  const all = [...texts, read(`../themes/${theme}/index.ts`)].join('')
  const missing = [...new Set(all.match(/[\u3000-\u9fff\uff00-\uffef]/g))].filter(
    (character) => !has.has(character),
  )
  expect(missing.join(''), 'run `pnpm fonts`').toBe('')
})

test('Chinese has none of the marks that the Latin fonts would draw too narrow', () => {
  for (const text of [...words, shell]) expect(text.match(/[“”‘’…]|——/g)).toBeNull()
})
