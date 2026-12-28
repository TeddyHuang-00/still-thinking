import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { games } from '../engine/games'
import { sheets } from '../ui/feats'
import * as en from './en'
import * as enAlbum from './en-album'
import * as enLater from './en-later'
import * as enMenu from './en-menu'
import * as enShell from './en-shell'
import { duration, amount, setLanguage } from './format'
import { plainly } from './plain'
import { en as plainEn } from './plain/en'
import { zh as plainZh } from './plain/zh'
import { best } from './speech.svelte'
import * as zh from './zh'
import * as zhAlbum from './zh-album'
import * as zhLater from './zh-later'
import * as zhMenu from './zh-menu'
import * as zhShell from './zh-shell'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const words = ['./zh.ts', './zh-later.ts', './zh-album.ts', './zh-menu.ts'].map(read)
const shell = read('./zh-shell.ts')
const plain = read('./plain/zh.ts')
const [garden, toybox] = ['garden', 'toybox'].map((id) => read(`../themes/${id}/index.ts`))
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
  ['cosy', [...words, ...news, plain, garden, toybox]],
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
  for (const text of [...words, shell, plain]) expect(text.match(/[“”‘’…]|——/g)).toBeNull()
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

/** Everything that is ever said, as far as it can be had with a few numbers. */
function* said(part: unknown, path = ''): Generator<[path: string, text: string]> {
  if (typeof part === 'string') yield [path, part]
  else if (typeof part === 'function') {
    for (const values of [
      [0, 1, 1, 1],
      [1, 2, 1, 1],
      [3, 4, 1, 1],
      ['', '', '', []],
    ]) {
      let told: unknown
      try {
        told = part(...values)
      } catch {
        // It wanted something else.
      }
      yield* said(told, path)
    }
  } else if (part && typeof part === 'object') {
    for (const [key, one] of Object.entries(part)) yield* said(one, `${path}.${key}`)
  }
}

test('captions and stamps on film have every Chinese character they need', () => {
  const has = new Set(read('../themes/film/fonts/brush.txt'))
  const written = [
    ...games.flatMap((game) => [zh.zh.place(game, 1), zh.zh.games[game]]),
    ...[...said(zh.zh), ...said(zhLater.zh)]
      .filter(([path]) => /\.(stamp|hung)$/.test(path) && !path.includes('modes'))
      .map(([, text]) => text),
  ]
  const missing = [...new Set(written.join('').match(/[\u3000-\u9fff\uff00-\uffef]/g))].filter(
    (character) => !has.has(character),
  )
  expect(missing.join(''), 'run `pnpm fonts`').toBe('')
})

test.each([
  [
    'en',
    /agent|copilot|hook|version|token|bandwidth|parameter|pipeline|deploy|cache|context|\bbugs?\b|while \(|train(s|ed|ing)?\b.*(agent|robot|version|you)/i,
    plainly(en.en, plainEn.words, plainEn.text),
    plainly(enLater.en, plainEn.words, plainEn.later),
    plainly(enAlbum.en, plainEn.words, plainEn.album),
  ],
  [
    'zh',
    /智能体|副驾|钩子|版本|token|带宽|参数|部署|缓存|上下文|超频|bug|while \(|队列|训练/i,
    plainly(zh.zh, plainZh.words, plainZh.text),
    plainly(zhLater.zh, plainZh.words, plainZh.later),
    plainly(zhAlbum.zh, plainZh.words, plainZh.album),
  ],
])('plain words have none of the trade: %s', (_, trade, text, later, album) => {
  const all = [...said({ text, later, album })]
  const left = all.filter(
    ([path, one]) =>
      trade.test(one) &&
      // The game itself has versions, and jokes stay jokes.
      !/^\.text\.(update|unreadable|news|report)|\.stamps\.\w+\.(name|quip)$|\.secrets\./.test(
        path,
      ),
  )
  expect(left).toEqual([])
})

test('every sheet of the album has a name', () => {
  expect(enAlbum.en.sheets).toHaveLength(sheets.length)
  expect(zhAlbum.zh.sheets).toHaveLength(sheets.length)
})
