import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { games, guests } from '../engine/games'
import { groups, groupSlots } from '../ui/bindings'
import { sheets } from '../ui/sticker-sheets'
import type { Text, Upgrades } from './en'
import type { Album } from './en/album'
import type { Later } from './en/later'
import type { MenuWords } from './en/menu'
import type { ShellWords } from './en/shell'
import type { StudioWords } from './en/studio'
import type { TaleWords } from './en/tale'
import { amount, count, duration, setLanguage } from './format'
import { plainly, type Plain } from './plain'
import { best, languages, tagOf, type Language } from './speech.svelte'

const all = Object.keys(languages) as Language[]
const others = all.filter((language) => language !== 'en')
/** Those with letters of their own */
const lettered = others.filter((language) => ['zh', 'ja', 'ko'].includes(language))

const studios = import.meta.glob<StudioWords>('./*/studio.ts', { import: 'default', eager: true })
const tales = import.meta.glob<TaleWords>('./*/tale.ts', { import: 'default', eager: true })

const wordsOf = async (language: Language) => ({
  index: (await import(`./${language}/index.ts`)).default as Text,
  upgrades: (await import(`./${language}/upgrades.ts`)).default as Upgrades,
  later: (await import(`./${language}/later.ts`)).default as Later,
  album: (await import(`./${language}/album.ts`)).default as Album,
  menu: (await import(`./${language}/menu.ts`)).default as MenuWords,
  shell: (await import(`./${language}/shell.ts`)).default as ShellWords,
  plain: (await import(`./${language}/plain.ts`)).default as Plain,
  // Check the language itself. Falling back to English here would hide a missing script.
  studio: studios[`./${language}/studio.ts`]!,
  tale: tales[`./${language}/tale.ts`]!,
})
type Words = Awaited<ReturnType<typeof wordsOf>>
const words = Object.fromEntries(
  await Promise.all(all.map(async (language) => [language, await wordsOf(language)])),
) as Record<Language, Words>

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const written = (language: Language, ...parts: (keyof Words)[]) =>
  parts.map((part) => read(`./${language}/${part}.ts`)).join('')

const LETTERS = /[\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/g

test('the game speaks the first language of the device that it knows', () => {
  expect(best(['ru-RU', 'en'])).toBe('ru')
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
    ru: ['1,23\u00a0млн', '2\u00a0ч 1\u00a0мин', '12\u00a0345', '1,00\u00a0трлн', '1,50e20'],
    fr: ['1,23\u00a0M', '2\u00a0h 1\u00a0min', '12\u202f345', '1,00\u00a0Bn', '1,50e20'],
  }
  for (const language of all) {
    setLanguage(tagOf(language), words[language].index.style)
    const some = [amount(1_234_567), duration(7265), count(12_345), amount(1e12), amount(1.5e20)]
    expect(some, language).toEqual(samples[language])
  }
  setLanguage('en', words.en.index.style)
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

test.each([
  'book/fonts.css',
  'terminal/look.css',
  'crt/look.css',
  'editor/look.css',
  'research/fonts.css',
  'cosy/fonts.css',
  'film/fonts.css',
  'stream/fonts.css',
  'novel/fonts.css',
])('the theme covers the Russian alphabet and number sign: %s', (sheet) => {
  const has = covered(read(`../themes/${sheet}`))
  const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'
  expect([...(alphabet + alphabet.toLowerCase() + '№')].filter((mark) => !has(mark))).toEqual([])
})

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
    const texts = written(
      language,
      'index',
      'upgrades',
      'later',
      'album',
      'menu',
      'shell',
      'plain',
      'studio',
      'tale',
    )
    expect(texts.match(/[“”‘’…]|——/g)).toBeNull()
  },
)

/**
 * Where every text stands, such as `sheets.3.name`. The compiler doesn't count lists. In how many
 * ways a crowd spells something is up to the language.
 */
const places = (part: unknown, path = ''): string[] =>
  part !== null && typeof part === 'object' && !/^\.echoes\.\w/.test(path)
    ? Object.entries(part).flatMap(([key, inner]) => places(inner, `${path}.${key}`))
    : [path]

test.each(others)('there is a text for everything in %s', (language) => {
  for (const part of [
    'index',
    'upgrades',
    'later',
    'album',
    'menu',
    'shell',
    'studio',
    'tale',
  ] as const) {
    // There may be more of some things, such as ways to say yes. Every language has names of
    // its own for large numbers.
    const needed = places(words.en[part]).filter((path) => !path.startsWith('.style.'))
    expect(words[language][part], part).toBeDefined()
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
      ['9', '9', '9', []],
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

/** Words that only those know who write code or talk to machines a lot. */
const trade: Record<Language, RegExp> = {
  en: /agent|copilot|hook|version|token|bandwidth|parameter|pipeline|deploy|cache|context|\bbugs?\b|while \(|train(s|ed|ing)?\b.*(agent|robot|version|you)/i,
  zh: /智能体|副驾|钩子|版本|token|带宽|参数|部署|缓存|上下文|超频|bug|while \(|队列|训练/i,
  ja: /エージェント|コパイロット|フック|バージョン|トークン|帯域|パラメータ|パイプライン|デプロイ|キャッシュ|コンテキスト|キュー|バグ|while \(|(エージェント|ロボット|バージョン).*学習/i,
  ko: /에이전트|코파일럿|훅|버전|토큰|대역폭|파라미터|파이프라인|배포|캐시|컨텍스트|대기열|버그|while \(|학습/i,
  es: /agente|copiloto|gancho|versión|versiones|token|\bbanda|parámetro|pipeline|despleg|caché|contexto|\bbugs?\b|while \(|entrena/i,
  de: /agent|copilot|hook|version|token|bandbreite|parameter|pipeline|cache|kontext|\bbugs?\b|while \(|trainier/i,
  ru: /агент|автопилот|хук|верси[яиюей]|токен|трафик|параметр|конвейер|кэш|контекст|баг|while \(|обуч[аеи]/i,
  fr: /\bagent|copilote|hook|version|token|débit|paramètre|pipeline|déploie|déployer|le cache|cache chaud|contexte|\bbugs?\b|while \(|entraîn/i,
}

test.each(all)('plain words have none of the trade: %s', (language) => {
  const { index, upgrades, later, album, plain } = words[language]
  const simple = {
    text: plainly(index, plain.words, plain.text),
    upgrades: plainly<Upgrades>(upgrades, plain.words, plain.upgrades),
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

test.each(all)(
  'the translated lessons match each editable key on every board in %s',
  (language) => {
    const { index, later } = words[language]
    for (const game of [...games, ...guests]) {
      const { keys } = game === 'mines' ? index.howTo.mines : later.howTo[game]
      expect(keys, game).toHaveLength(groups[game].length)
      for (const [at, group] of groups[game].entries()) {
        const [key, does] = keys[at]!
        expect(does, game).toBeTruthy()
        if (group === 'digits') expect(key, game).toBe('digits')
        else if (group === 'move') expect(key, game).toBe('←↑↓→')
        else if (group === 'steer') expect(key, game).toBe('←↑↓→ / WASD')
        else if (group === 'across') expect(key, game).toBe('←→')
        else if (group === 'remove') expect(key.split(' / '), game).toHaveLength(2)
        else if (group !== 'pause' && group !== 'play') {
          expect(key.toLowerCase(), game).toBe(groupSlots(game, group)[0]!.initial)
        }
      }
    }
  },
)

test.each(all)('each sticker fits seven characters in %s', (language) => {
  for (const { face } of Object.values(words[language].album.stamps)) {
    expect([...face].length, face).toBeLessThanOrEqual(7)
  }
})

test.each(all)('every sheet of the album has a name: %s', (language) => {
  expect(words[language].album.sheets).toHaveLength(sheets.length)
})

test('tips say where something is only if the page has looked', () => {
  const tips = Object.entries(words.en.upgrades)
  for (const [upgrade, { tip }] of tips) {
    if (typeof tip === 'string')
      expect(tip, upgrade).not.toMatch(/\b(above|below|beside|next to|further (up|down))\b/i)
  }
  const looking = tips.filter(([, { tip }]) => typeof tip === 'function').map(([name]) => name)
  expect(looking.length).toBeGreaterThan(7)
  for (const language of all) {
    const { index, upgrades, plain } = words[language]
    for (const [shop, note] of [
      [upgrades, index.tip],
      [
        plainly<Upgrades>(upgrades, plain.words, plain.upgrades),
        plainly(index, plain.words, plain.text).tip,
      ],
    ] as const) {
      const places = Object.values(note.places)
      expect(new Set(places).size, language).toBe(5)
      for (const upgrade of looking) {
        const { tip } = shop[upgrade as keyof typeof shop]
        for (const place of places)
          expect((tip as (at: string) => string)(place), `${language} ${upgrade}`).toContain(place)
      }
    }
  }
})
