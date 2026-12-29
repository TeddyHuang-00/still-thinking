/**
 * Small copies of the fonts of the themes, with only the letters that the game says something
 * with. They are made from the texts whenever the game is built, and again while somebody
 * changes a text. The licence of all fonts allows this, and stays with the copies.
 */
import { createHash, randomUUID } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, relative } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import subsetFont from 'subset-font'
import { runnerImport, type Plugin } from 'vite'

type Options = NonNullable<Parameters<typeof subsetFont>[2]>

const web = new URL('.', import.meta.url)
const at = (path: string) => new URL(path, web)
const read = (path: string) => readFileSync(at(path), 'utf8')

/** Everything that the fonts depend on. */
const INPUTS = ['src/text/*/*.ts', 'src/text/speech.svelte.ts', 'src/releases/*/news.ts']
const inputs = () => globSync(INPUTS, { cwd: web }).sort()

/** The languages with letters of their own. */
type Language = 'zh' | 'ja' | 'ko'

/** Han, Kana and Hangul, with their punctuation */
const LETTERS = /[\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/g
const RANGE = 'U+3000-9FFF, U+AC00-D7A3, U+FF00-FFEF'
const lettersIn = (...texts: string[]) => [...new Set(texts.join('').match(LETTERS))].sort()

/** From one character to another */
const range = (from: number, to: number) =>
  String.fromCharCode(...Array.from({ length: to - from + 1 }, (_, step) => from + step))

/** What English and the numbers of every language need. */
const usual = `${range(0x20, 0x7e)}\u00a0¥°·×ö–—‘’“”…−`
/** What other European languages add to them. */
const accents = [...range(0xc0, 0xff), ...'¡¿«»Œœ‚„'].filter((one) => !usual.includes(one)).join('')
const latin = usual + accents
/** What boards and lines are drawn with, as far as a font has it. */
const signs = `${range(0x2500, 0x259f)}←↑→↓⇄▲▼❯⌘★☆`

/** What a part of the texts says in one language. */
const said = (language: Language, part: string) => read(`src/text/${language}/${part}.ts`)

/** What the news say in one language. */
function news(language: Language): string[] {
  const told = new RegExp(`\\b${language}: (\\{[^}]*\\}|'[^'\\n]*')`, 'g')
  return globSync('src/releases/*/news.ts', { cwd: web }).flatMap(
    (path) => read(path).match(told) ?? [],
  )
}

/** The texts themselves, some of which depend on numbers, or on a game. */
interface Texts {
  index: typeof import('./src/text/en/index').default
  later: typeof import('./src/text/en/later').default
  album: typeof import('./src/text/en/album').default
}

async function textsOf(language: Language): Promise<Texts> {
  const load = async (part: string) => {
    const { module } = await runnerImport<{ default: never }>(`/src/text/${language}/${part}.ts`, {
      root: web.pathname,
      configFile: false,
      logLevel: 'error',
      plugins: [svelte({ configFile: false })],
    })
    return module.default
  }
  const [index, later, album] = await Promise.all(['index', 'later', 'album'].map(load))
  return { index: index!, later: later!, album: album! }
}

/** What the headings of all pages say. Any others are found, too, but fetched a little later. */
function headings({ index, later, album }: Texts): string[] {
  const { shop, bots, howTo, menu, steps } = index
  const { hooks, main, research, progress, volume, gallery } = later
  const some = [1, 2, 3]
  return lettersIn(
    ...[index.title, index.records, index.pages, ...Object.values(index.games)],
    ...[shop.tools, shop.numbers, shop.queue.heading, howTo.open, howTo.tools, menu.open],
    ...some.flatMap((one) => [bots.heading(one), steps.edition(one), steps.volume(one)]),
    ...[steps.newVolume(2), steps.page, steps.newEdition],
    ...[hooks.heading, main.heading, research.heading, gallery.heading, gallery.next],
    ...[...research.branches, ...progress.branches].map(({ name }) => name),
    ...[progress.talents, progress.coming, volume.yours, volume.current, volume.preview],
    ...[index.elsewhere, index.missing, index.away, index.update].map(({ heading }) => heading),
    ...[...album.sheets.slice(0, 2).map(({ name }) => name), album.secret, album.figures.bests],
  )
}

/** What is stamped on finished boards, and written where they hang. */
const stamps = (texts: object): string[] =>
  Object.entries(texts).flatMap(([key, one]: [string, unknown]) => {
    if (/^(stamp|hung)$/.test(key) && typeof one === 'string') return [one]
    return one && typeof one === 'object' ? stamps(one) : []
  })

/** What is written by hand on film: headings, the place of every board, and stamps. */
function captions(texts: Texts): string[] {
  const { index, later } = texts
  const games = Object.keys(index.games) as (keyof typeof index.games)[]
  const places = games.map((game) => index.place(game, 1))
  return lettersIn(...headings(texts), ...places, ...stamps(index), ...stamps(later))
}

/** Where a font says who made it and how it is licensed. */
const COPYRIGHT_AND_LICENCE = [0, 13, 14]
const CACHE = 'node_modules/.cache/fonts/'

const hashOf = (...parts: unknown[]) =>
  createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 32)

const versionOf = (name: string) =>
  (JSON.parse(read(`node_modules/${name}/package.json`)) as { version: string }).version

/** Others may read the same file, or make it at the same time. */
async function write(path: string, content: Buffer | string) {
  const old = await readFile(at(path)).catch(() => undefined)
  if (old?.equals(Buffer.from(content))) return
  await mkdir(at(dirname(path)), { recursive: true })
  const draft = at(`${path}.${randomUUID()}`)
  await writeFile(draft, content)
  await rename(draft, at(path))
}

/** The copies that this version of the texts needs. */
const used = new Set<string>()

/**
 * Makes a small copy of a font, unless there is one from before. Each has a hash of its own, so
 * a new text only costs those that have to learn a letter.
 */
async function copy(path: string, source: string, letters: string, some: Options = {}) {
  const options: Options = {
    targetFormat: 'woff2',
    preserveNameIds: COPYRIGHT_AND_LICENCE,
    ...some,
  }
  const [scope, name] = source.split('/')
  const versions = [versionOf(`${scope}/${name}`), versionOf('subset-font')]
  const cached = `${CACHE}${hashOf(source, versions, letters, options)}.woff2`
  used.add(cached)
  let small: Buffer | undefined = await readFile(at(cached)).catch(() => undefined)
  if (!small) {
    small = await subsetFont(await readFile(at(`node_modules/${source}`)), letters, options)
    await write(cached, small)
  }
  await write(`src/themes/${path}.woff2`, small)
}

/** Weights that go smoothly from one to another */
const weights = (min: number, max: number): Options => ({
  variationAxes: { wght: { min, max } },
})

/** The letters of a language, in a font for headings and wherever a few words stand out. */
interface Letters {
  path: string
  family: string
  weight: string
  source: string
  all: string[]
}

/**
 * Such a font is in three parts, of which a browser fetches only those that it needs: the
 * letters of headings, those of short words, and the rest. Where several have a letter, the
 * last one counts.
 */
async function parts(
  { path, family, weight, source, all }: Letters,
  titles: string[],
  short: string[],
) {
  const first = all.filter((letter) => titles.includes(letter))
  const second = all.filter((letter) => !first.includes(letter) && short.includes(letter))
  const third = all.filter((letter) => !first.includes(letter) && !short.includes(letter))
  const sheet = await Promise.all(
    [third, second, first].map(async (some, turn) => {
      const file = `${path}-${3 - turn}`
      await copy(file, source, some.join(''))
      const codes = some.map((letter) => `U+${letter.codePointAt(0)!.toString(16)}`)
      return `@font-face {
  font-family: '${family}';
  font-display: swap;
  font-weight: ${weight};
  src: url('./${file.split('/').at(-1)}.woff2') format('woff2');
  unicode-range: ${turn === 0 ? RANGE : codes.join(', ')};
}
`
    }),
  )
  await write(`src/themes/${path}.css`, sheet.join('\n'))
}

const serif = {
  zh: ['song', 'Still Thinking Song', 'noto-serif-sc/files/noto-serif-sc-chinese-simplified-900'],
  ja: ['mincho', 'Still Thinking Mincho', 'noto-serif-jp/files/noto-serif-jp-japanese-900'],
  ko: ['myeongjo', 'Still Thinking Myeongjo', 'noto-serif-kr/files/noto-serif-kr-korean-900'],
} as const
const merry = {
  zh: ['happy', 'Still Thinking Happy', 'zcool-kuaile/files/zcool-kuaile-chinese-simplified-400'],
  ja: ['pop', 'Still Thinking Pop', 'mochiy-pop-one/files/mochiy-pop-one-japanese-400'],
  ko: ['jua', 'Still Thinking Jua', 'jua/files/jua-korean-400'],
} as const
const pens = {
  zh: ['brush', 'long-cang/files/long-cang-chinese-simplified-400'],
  ja: ['marker', 'yusei-magic/files/yusei-magic-japanese-400'],
  ko: ['nanum-pen', 'nanum-pen-script/files/nanum-pen-script-korean-400'],
} as const
const pixels = { zh: ['sc', 'extra'], ja: ['jp', 'extra'], ko: ['kr', 'korean'] } as const

/** The fonts with the letters of one language. */
async function lettered(language: Language) {
  const file = (path: string) => `@fontsource/${path}-normal.woff2`
  const words = await textsOf(language)
  const titles = headings(words)
  const pages = ['index', 'later', 'album', 'menu'].map((part) => said(language, part))
  const texts = [...pages, ...news(language)]
  // Those of buttons, notices and dialogs, which may also be in the font for headings.
  const short = lettersIn(...(pages.join('').match(/'[^'\n]{1,8}'/g) ?? []))

  const [song, serifs, songFile] = serif[language]
  const book: Letters = {
    path: `book/fonts/${song}`,
    family: serifs,
    weight: '400 900',
    source: file(songFile),
    all: lettersIn(...texts),
  }
  const [happy, merries, happyFile] = merry[language]
  const cosy: Letters = {
    path: `cosy/fonts/${happy}`,
    family: merries,
    weight: 'normal',
    source: file(happyFile),
    all: lettersIn(...texts, said(language, 'plain')),
  }
  const [pen, penFile] = pens[language]
  const [region, part] = pixels[language]
  const pixel = `fusion-pixel-12px-monospaced-${region}`
  const shell = lettersIn(...texts, said(language, 'shell'))
  await Promise.all([
    parts(book, titles, short),
    parts(cosy, titles, short),
    // Only captions and stamps are written by hand, because these letters are large.
    copy(`film/fonts/${pen}`, file(penFile), captions(words).join('')),
    copy(`crt/fonts/pixel-${region}`, file(`${pixel}/files/${pixel}-${part}-400`), shell.join('')),
  ])
}

/** The fonts that every language needs. */
async function shared() {
  const variable = (name: string, file: string) => `@fontsource-variable/${name}/files/${file}`
  const plain = (name: string, file: string) => `@fontsource/${name}/files/${file}-normal.woff2`
  const upright = (name: string) => variable(name, `${name}-latin-wght-normal.woff2`)
  const stix = (style: string) => variable('stix-two-text', `stix-two-text-${style}.woff2`)
  const mono = (part: string) => variable('jetbrains-mono', `jetbrains-mono-${part}.woff2`)
  const pixel = (part: string) =>
    plain('fusion-pixel-12px-monospaced-sc', `fusion-pixel-12px-monospaced-sc-${part}-400`)
  // Languages are listed in every language.
  const names = lettersIn(read('src/text/speech.svelte.ts')).join('')
  // Without fractions and joined letters, which look the same as separate ones here.
  const single = { ...weights(400, 800), noLayoutClosure: true }
  await Promise.all([
    copy('book/fonts/besley', upright('besley'), usual, weights(400, 900)),
    copy('book/fonts/libre-franklin', upright('libre-franklin'), usual, single),
    // Nobody has to wait for these who doesn't need them.
    copy('book/fonts/besley-accents', upright('besley'), accents, weights(400, 900)),
    copy('book/fonts/libre-franklin-accents', upright('libre-franklin'), accents, single),

    copy('terminal/fonts/mono', mono('latin-wght-normal'), latin + signs, weights(400, 800)),
    copy('terminal/fonts/symbols', mono('extra-wght-normal'), latin + signs, weights(400, 800)),
    copy('editor/fonts/inter', upright('inter'), latin, weights(400, 700)),
    copy('research/fonts/stix', stix('latin-wght-normal'), latin, weights(400, 700)),
    copy('research/fonts/stix-italic', stix('latin-wght-italic'), latin, weights(400, 700)),
    copy('research/fonts/theta', stix('greek-wght-italic'), 'θ', { variationAxes: { wght: 400 } }),

    // Two themes share these.
    copy('cosy/fonts/nunito', upright('nunito'), latin, weights(400, 900)),
    copy('cosy/fonts/baloo', upright('baloo-2'), latin, weights(400, 800)),
    copy('garden/fonts/londrina', plain('londrina-solid', 'londrina-solid-latin-400'), latin),

    copy('film/fonts/edge', plain('barlow-condensed', 'barlow-condensed-latin-500'), latin),
    copy('film/fonts/edge-bold', plain('barlow-condensed', 'barlow-condensed-latin-600'), latin),
    copy('film/fonts/date', plain('doto', 'doto-latin-900'), latin),
    copy(
      'film/fonts/pen',
      plain('covered-by-your-grace', 'covered-by-your-grace-latin-400'),
      latin,
    ),

    copy('crt/fonts/vt323', plain('vt323', 'vt323-latin-400'), latin + signs),
    copy('crt/fonts/symbols', pixel('extra'), signs + names),
    copy('crt/fonts/hangul', pixel('korean'), names),
    // The other file has all arrows but these.
    copy('crt/fonts/arrows', pixel('latin'), '↑↓'),
  ])
}

/** Makes whatever is missing, which is nothing if no text has needed another letter. */
async function make() {
  used.clear()
  await Promise.all([shared(), ...(['zh', 'ja', 'ko'] as const).map(lettered)])
  const old = globSync(`${CACHE}*.woff2`, { cwd: web }).filter((path) => !used.has(path))
  await Promise.all(old.map((path) => rm(at(path), { force: true })))
}

export const fonts = (): Plugin => ({
  name: 'fonts',
  async config(_, { isPreview }) {
    if (!isPreview) await make()
  },
  configureServer({ watcher, config }) {
    let last = Promise.resolve()
    watcher.on('change', (path) => {
      if (!inputs().includes(relative(web.pathname, path))) return
      last = last.then(make).catch((error: Error) => config.logger.error(error.message))
    })
  },
})
