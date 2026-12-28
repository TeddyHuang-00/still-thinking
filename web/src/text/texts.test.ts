import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { games } from '../engine/games'
import { sheets } from '../ui/feats'
import type { Text } from './en'
import type { Album } from './en/album'
import type { Later } from './en/later'
import type { MenuWords } from './en/menu'
import type { ShellWords } from './en/shell'
import { amount, count, duration, setLanguage } from './format'
import { plainly, type Plain } from './plain'
import { best, languages, tagOf, type Language } from './speech.svelte'

const all = Object.keys(languages) as Language[]
const others = all.filter((language) => language !== 'en')
/** Those with letters of their own */
const lettered = others.filter((language) => ['zh', 'ja', 'ko'].includes(language))

const wordsOf = async (language: Language) => ({
  index: (await import(`./${language}/index.ts`)).default as Text,
  later: (await import(`./${language}/later.ts`)).default as Later,
  album: (await import(`./${language}/album.ts`)).default as Album,
  menu: (await import(`./${language}/menu.ts`)).default as MenuWords,
  shell: (await import(`./${language}/shell.ts`)).default as ShellWords,
  plain: (await import(`./${language}/plain.ts`)).default as Plain,
})
type Words = Awaited<ReturnType<typeof wordsOf>>
const words = Object.fromEntries(
  await Promise.all(all.map(async (language) => [language, await wordsOf(language)])),
) as Record<Language, Words>

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const written = (language: Language, ...parts: (keyof Words)[]) =>
  parts.map((part) => read(`./${language}/${part}.ts`)).join('')
const news = globSync('src/releases/*/news.ts').map((path) => readFileSync(path, 'utf8'))
const told = (language: Language) =>
  news
    .flatMap((one) => one.match(new RegExp(`\\b${language}: (\\{[^}]*\\}|'[^'\\n]*')`, 'g')) ?? [])
    .join('')

const LETTERS = /[\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/g

test('the game speaks the first language of the device that it knows', () => {
  expect(best(['zh-TW', 'en'])).toBe('zh')
  expect(best(['nl-BE', 'en-GB', 'zh'])).toBe('en')
  expect(best(['nl'])).toBe('en')
  expect(best([])).toBe('en')
})

test('numbers and times are written the way each language does', () => {
  const samples: Record<Language, string[]> = {
    en: ['1.23M', '2h 1m', '12,345', '1.00T', '1.50e20'],
    zh: ['123万', '2小时1分', '12,345', '1.00万亿', '1.50e20'],
    ja: ['123万', '2時間1分', '12,345', '1.00兆', '1.50e20'],
    ko: ['123만', '2시간 1분', '12,345', '1.00조', '1.50e20'],
    es: ['1,23\u00a0M', '2\u00a0h 1\u00a0min', '12.345', '1,00\u00a0B', '1,50e20'],
    de: ['1,23\u00a0Mio.', '2\u00a0h 1\u00a0min', '12.345', '1,00\u00a0Bio.', '1,50e20'],
    fr: ['1,23\u00a0M', '2\u00a0h 1\u00a0min', '12\u202f345', '1,00\u00a0Bn', '1,50e20'],
  }
  for (const language of all) {
    setLanguage(tagOf(language), words[language].index.style)
    const some = [amount(1_234_567), duration(7265), count(12_345), amount(1e12), amount(1.5e20)]
    expect(some, language).toEqual(samples[language])
  }
  setLanguage('en', words.en.index.style)
})

test.each(
  lettered.flatMap((language) =>
    (
      [
        ['book', ['index', 'later', 'album', 'menu']],
        ['crt', ['index', 'later', 'album', 'menu', 'shell']],
        ['cosy', ['index', 'later', 'album', 'menu', 'plain']],
      ] as [string, (keyof Words)[]][]
    ).map(([theme, parts]) => ({ language, theme, parts })),
  ),
)('$theme has every letter that it needs for $language', ({ language, theme, parts }) => {
  const has = new Set(read(`../themes/${theme}/fonts/${language}.txt`))
  const needed = (written(language, ...parts) + told(language)).match(LETTERS)
  const missing = [...new Set(needed)].filter((letter) => !has.has(letter))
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
    const files = globSync(['src/text/*/*.ts', 'src/releases/*/news.ts'])
    const all = files.map((path) => readFileSync(path, 'utf8')).join('')
    const marks = new Set(all.replace(LETTERS, '').match(/[^\n -~]/g))
    // The book has no arrows, and those of the device go well with it.
    const missing = [...marks].filter(
      (mark) => !has(mark) && !(sheet.startsWith('book') && /[←-↓─-╿]/.test(mark)),
    )
    expect(missing).toEqual([])
  },
)

test.each(lettered.filter((language) => language !== 'ko'))(
  '%s has none of the marks that the Latin fonts would draw too narrow',
  (language) => {
    const texts = written(language, 'index', 'later', 'album', 'menu', 'shell', 'plain')
    expect(texts.match(/[“”‘’…]|——/g)).toBeNull()
  },
)

/** Where every text stands, such as `sheets.3.name`. The compiler doesn't count lists. */
const places = (part: unknown, path = ''): string[] =>
  part !== null && typeof part === 'object'
    ? Object.entries(part).flatMap(([key, inner]) => places(inner, `${path}.${key}`))
    : [path]

test.each(others)('there is a text for everything in %s', (language) => {
  for (const part of ['index', 'later', 'album', 'menu', 'shell'] as const) {
    // There may be more of some things, such as ways to say yes. Every language has names of
    // its own for large numbers.
    const needed = places(words.en[part]).filter((path) => !path.startsWith('.style.'))
    expect(places(words[language][part]), part).toEqual(expect.arrayContaining(needed))
  }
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

test.each(lettered)('captions and stamps on film have every letter they need: %s', (language) => {
  const { index, later } = words[language]
  const has = new Set(read(`../themes/film/fonts/${language}.txt`))
  const stamped = [
    ...games.flatMap((game) => [index.place(game, 1), index.games[game]]),
    ...[...said(index), ...said(later)]
      .filter(([path]) => /\.(stamp|hung)$/.test(path) && !path.includes('modes'))
      .map(([, text]) => text),
  ]
  const missing = [...new Set(stamped.join('').match(LETTERS))].filter((letter) => !has.has(letter))
  expect(missing.join(''), 'run `pnpm fonts`').toBe('')
})

/** Words that only those know who write code or talk to machines a lot. */
const trade: Record<Language, RegExp> = {
  en: /agent|copilot|hook|version|token|bandwidth|parameter|pipeline|deploy|cache|context|\bbugs?\b|while \(|train(s|ed|ing)?\b.*(agent|robot|version|you)/i,
  zh: /智能体|副驾|钩子|版本|token|带宽|参数|部署|缓存|上下文|超频|bug|while \(|队列|训练/i,
  ja: /エージェント|コパイロット|フック|バージョン|トークン|帯域|パラメータ|パイプライン|デプロイ|キャッシュ|コンテキスト|キュー|バグ|while \(|(エージェント|ロボット|バージョン).*学習/i,
  ko: /에이전트|코파일럿|훅|버전|토큰|대역폭|파라미터|파이프라인|배포|캐시|컨텍스트|대기열|버그|while \(|학습/i,
  es: /agente|copiloto|gancho|versión|versiones|token|ancho de banda|parámetro|pipeline|despleg|caché|contexto|\bbugs?\b|while \(|entrena/i,
  de: /agent|copilot|hook|version|token|bandbreite|parameter|pipeline|cache|kontext|\bbugs?\b|while \(|trainier/i,
  fr: /\bagent|copilote|hook|version|token|bande passante|paramètre|pipeline|déploie|déployer|le cache|cache chaud|contexte|\bbugs?\b|while \(|entraîn/i,
}

test.each(all)('plain words have none of the trade: %s', (language) => {
  const { index, later, album, plain } = words[language]
  const simple = {
    text: plainly(index, plain.words, plain.text),
    later: plainly(later, plain.words, plain.later),
    album: plainly(album, plain.words, plain.album),
  }
  const left = [...said(simple)].filter(
    ([path, one]) =>
      trade[language].test(one) &&
      // The game itself has versions, and jokes stay jokes.
      !/^\.text\.(update|unreadable)|\.stamps\.\w+\.(name|quip)$|\.secrets\./.test(path),
  )
  expect(left).toEqual([])
})

test.each(all)('every sheet of the album has a name: %s', (language) => {
  expect(words[language].album.sheets).toHaveLength(sheets.length)
})
