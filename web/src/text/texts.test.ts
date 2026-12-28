import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { sheets } from '../ui/feats'
import * as en from './en'
import * as enAlbum from './en-album'
import * as enLater from './en-later'
import * as enMenu from './en-menu'
import * as enShell from './en-shell'
import { duration, amount, setLanguage } from './format'
import { best } from './speech.svelte'
import * as zh from './zh'
import * as zhAlbum from './zh-album'
import * as zhLater from './zh-later'
import * as zhMenu from './zh-menu'
import * as zhShell from './zh-shell'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const words = ['./zh.ts', './zh-later.ts', './zh-album.ts', './zh-menu.ts'].map(read)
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

/** The characters that the fonts of a theme are used for. */
function covered(sheet: string) {
  const ranges = [...sheet.matchAll(/unicode-range:([^;]+);/g)].flatMap(([, list]) =>
    list!.split(',').map((range) => {
      const [from, to = from] = range.trim().slice(2).split('-')
      return [parseInt(from!, 16), parseInt(to!, 16)] as const
    }),
  )
  return (character: string) =>
    ranges.some(([from, to]) => character.charCodeAt(0) >= from && character.charCodeAt(0) <= to)
}

test.each(['book/fonts.css', 'terminal/look.css', 'crt/look.css'])(
  'no text needs a mark that the fonts leave out: %s',
  (sheet) => {
    const has = covered(read(`../themes/${sheet}`))
    const files = globSync(['src/text/*.ts', 'src/releases/*/news.ts'], {
      exclude: ['**/*.test.ts'],
    })
    const all = files.map((path) => readFileSync(path, 'utf8')).join('')
    const marks = new Set(all.match(/[^\n -~\u3000-\u9fff\uff00-\uffef]/g))
    // The book has no arrows, and those of the device go well with it.
    const missing = [...marks].filter(
      (mark) => !has(mark) && !(sheet.startsWith('book') && /[←-↓─-╿]/.test(mark)),
    )
    expect(missing).toEqual([])
  },
)

test('Chinese has none of the marks that the Latin fonts would draw too narrow', () => {
  for (const text of [...words, shell]) expect(text.match(/[“”‘’…]|——/g)).toBeNull()
})

/** Where every text stands, such as `sheets.3.name`. The compiler doesn't count lists. */
const places = (part: unknown, path = ''): string[] =>
  part !== null && typeof part === 'object'
    ? Object.entries(part).flatMap(([key, inner]) => places(inner, `${path}.${key}`))
    : [path]

test.each([
  ['the game', en.en, zh.zh],
  ['later parts', enLater.en, zhLater.zh],
  ['the album', enAlbum.en, zhAlbum.zh],
  ['the menu', enMenu.en, zhMenu.zh],
  ['the command line', enShell.en, zhShell.zh],
])('both languages have a text for everything: %s', (_, english, chinese) => {
  // There may be more of some things, such as ways to say yes.
  expect(places(chinese)).toEqual(expect.arrayContaining(places(english)))
})

test('every sheet of the album has a name', () => {
  expect(enAlbum.en.sheets).toHaveLength(sheets.length)
  expect(zhAlbum.zh.sheets).toHaveLength(sheets.length)
})
