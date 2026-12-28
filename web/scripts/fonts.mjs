// Makes small copies of the fonts of the themes, with only the characters and
// weights that the game uses. Run `pnpm fonts` after changing either, and after
// changing any Chinese, Japanese or Korean text. The licence of all fonts allows this, and
// stays with the copies.
import { existsSync } from 'node:fs'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { format } from 'prettier'
import subsetFont from 'subset-font'

const latin = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join('')
/** What English and the numbers of every language need. */
const usual = `${latin}\u00a0¥°·×ö–—‘’“”…−`
/** What other European languages add to them. */
const accents = [
  ...Array.from({ length: 64 }, (_, at) => String.fromCharCode(0xc0 + at)),
  ...'¡¿«»Œœ‚„',
]
  .filter((character) => !usual.includes(character))
  .join('')
const characters = usual + accents

/** Where a font says who made it and how it is licensed. */
const COPYRIGHT_AND_LICENCE = [0, 13, 14]

const web = new URL('..', import.meta.url)
const read = (path) => readFile(new URL(path, web), 'utf8')

async function copy(theme, name, source, characters, options) {
  const font = await readFile(new URL(`node_modules/${source}`, web))
  const small = await subsetFont(font, characters, {
    targetFormat: 'woff2',
    preserveNameIds: COPYRIGHT_AND_LICENCE,
    ...options,
  })
  await writeFile(new URL(`src/themes/${theme}/fonts/${name}.woff2`, web), small)
  console.log(`${name}: ${font.length} -> ${small.length} bytes`)
}

for (const [name, wght, noLayoutClosure] of [
  ['besley', { min: 400, max: 900 }, false],
  // Without fractions and joined letters, which look the same as separate ones here.
  ['libre-franklin', { min: 400, max: 800 }, true],
]) {
  const source = `@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`
  const options = { variationAxes: { wght }, noLayoutClosure }
  await copy('book', name, source, usual, options)
  // Nobody has to wait for these who doesn't need them.
  await copy('book', `${name}-accents`, source, accents, options)
}

/** The languages with letters of their own that have been translated. */
const languages = ['zh', 'ja', 'ko'].filter((one) => existsSync(new URL(`src/text/${one}`, web)))

const LETTERS = /[\u3000-\u9fff\uac00-\ud7a3\uff00-\uffef]/g
const RANGE = 'U+3000-9FFF, U+AC00-D7A3, U+FF00-FFEF'
const lettersIn = (text) => [...new Set(text.match(LETTERS))].sort().join('')

/** The words of a language, by part. */
const words = (language, ...parts) =>
  Promise.all(parts.map((part) => read(`src/text/${language}/${part}.ts`)))

const releases = (await readdir(new URL('src/releases', web))).filter((name) => /^\d+$/.test(name))
const news = await Promise.all(releases.map((version) => read(`src/releases/${version}/news.ts`)))
/** The news in one language. */
const told = (language) =>
  news.flatMap(
    (all) => all.match(new RegExp(`\\b${language}: (\\{[^}]*\\}|'[^'\\n]*')`, 'g')) ?? [],
  )

/** The letters of a language that a theme needs. A test compares the list with the texts. */
async function needed(theme, language, ...parts) {
  const texts = await words(language, 'index', 'later', 'album', 'menu', ...parts)
  const all = lettersIn([...texts, ...told(language)].join(''))
  console.log(`${theme}: ${[...all].length} letters for ${language}`)
  await writeFile(new URL(`src/themes/${theme}/fonts/${language}.txt`, web), `${all}\n`)
  return all
}

/** What the headings of all pages say. Any others are found, too, but fetched a little later. */
const headings = async (language) => lettersIn(await read(`scripts/headings/${language}.txt`))

/** Words of buttons, notices and dialogs, which may also be in the font for headings. */
async function short(language) {
  const texts = await words(language, 'index', 'later', 'album', 'menu', 'shell')
  return lettersIn(
    texts
      .join('')
      .match(/'[^'\n]{1,8}'/g)
      .join(''),
  )
}

/** The letters of all headings, and of what is stamped on a finished board. */
async function captions(language) {
  const said = (await words(language, 'index', 'later')).join('')
  const stamps = said.match(/\b(?:stamp|hung): '[^'\n]+'|const (?:places|games)[^}]+/g)
  const all = lettersIn(`${await headings(language)}${stamps.join('')}`)
  await writeFile(new URL(`src/themes/film/fonts/${language}.txt`, web), `${all}\n`)
  return all
}

/**
 * A font for headings with the letters of a language, in three parts, of which a browser
 * fetches only those that it needs. Where several have a letter, the last one counts.
 */
async function parts(theme, language, name, family, weight, source, all) {
  const has = (some) => [...all].filter((character) => some.includes(character)).join('')
  const first = has(await headings(language))
  const second = [...has(await short(language))]
    .filter((character) => !first.includes(character))
    .join('')
  const third = [...all].filter((character) => !`${first}${second}`.includes(character)).join('')
  const faces = []
  for (const [at, some] of [third, second, first].entries()) {
    const file = `${name}-${3 - at}`
    await copy(theme, file, source, some, {})
    const range = [...some].map((character) => `U+${character.codePointAt(0).toString(16)}`)
    faces.push(`@font-face {
      font-family: '${family}';
      font-display: swap;
      font-weight: ${weight};
      src: url('./${file}.woff2') format('woff2');
      unicode-range: ${at === 0 ? RANGE : range.join(', ')};
    }`)
  }
  const css = `/* Made by \`scripts/fonts.mjs\`. */\n\n${faces.join('\n\n')}`
  const style = { parser: 'css', printWidth: 100 }
  await writeFile(new URL(`src/themes/${theme}/fonts/${name}.css`, web), await format(css, style))
}

const serif = {
  zh: ['song', 'Still Thinking Song', 'noto-serif-sc/files/noto-serif-sc-chinese-simplified-900'],
  ja: ['mincho', 'Still Thinking Mincho', 'noto-serif-jp/files/noto-serif-jp-japanese-900'],
  ko: ['myeongjo', 'Still Thinking Myeongjo', 'noto-serif-kr/files/noto-serif-kr-korean-900'],
}
const merry = {
  zh: ['happy', 'Still Thinking Happy', 'zcool-kuaile/files/zcool-kuaile-chinese-simplified-400'],
  ja: ['pop', 'Still Thinking Pop', 'mochiy-pop-one/files/mochiy-pop-one-japanese-400'],
  ko: ['jua', 'Still Thinking Jua', 'jua/files/jua-korean-400'],
}
const pens = {
  zh: ['brush', 'long-cang/files/long-cang-chinese-simplified-400'],
  ja: ['marker', 'yusei-magic/files/yusei-magic-japanese-400'],
  ko: ['nanum-pen', 'nanum-pen-script/files/nanum-pen-script-korean-400'],
}
const pixels = { zh: ['sc', 'extra'], ja: ['jp', 'extra'], ko: ['kr', 'korean'] }

for (const language of languages) {
  const source = (path) => `@fontsource/${path}-normal.woff2`
  const [name, family, file] = serif[language]
  await parts(
    'book',
    language,
    name,
    family,
    '400 900',
    source(file),
    await needed('book', language),
  )

  const [cosy, cosyFamily, cosyFile] = merry[language]
  const all = await needed('cosy', language, 'plain')
  await parts('cosy', language, cosy, cosyFamily, 'normal', source(cosyFile), all)

  // Only captions and stamps are written by hand, because these letters are large.
  const [pen, penFile] = pens[language]
  await copy('film', pen, source(penFile), await captions(language))

  const [region, part] = pixels[language]
  const font = `fusion-pixel-12px-monospaced-${region}`
  const screen = await needed('crt', language, 'shell')
  await copy('crt', `pixel-${region}`, source(`${font}/files/${font}-${part}-400`), screen)
}

/** What boards and lines are drawn with, as far as a font has it. */
const drawing = Array.from({ length: 0xa0 }, (_, at) => String.fromCharCode(0x2500 + at)).join('')
const signs = `${drawing}←↑→↓⇄▲▼❯⌘★☆`
const symbols = characters + signs

const mono = '@fontsource-variable/jetbrains-mono/files/jetbrains-mono'
const weights = { variationAxes: { wght: { min: 400, max: 800 } } }
await copy('terminal', 'mono', `${mono}-latin-wght-normal.woff2`, symbols, weights)
await copy(
  'editor',
  'inter',
  '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  characters,
  { variationAxes: { wght: { min: 400, max: 700 } } },
)
const stix = '@fontsource-variable/stix-two-text/files/stix-two-text'
for (const style of ['normal', 'italic']) {
  await copy(
    'research',
    style === 'normal' ? 'stix' : 'stix-italic',
    `${stix}-latin-wght-${style}.woff2`,
    characters,
    { variationAxes: { wght: { min: 400, max: 700 } } },
  )
}
await copy('research', 'theta', `${stix}-greek-wght-italic.woff2`, 'θ', {
  variationAxes: { wght: 400 },
})
await copy('terminal', 'symbols', `${mono}-extra-wght-normal.woff2`, symbols, weights)

// Two themes share these.
for (const [name, source, min, max] of [
  ['nunito', 'nunito', 400, 900],
  ['baloo', 'baloo-2', 400, 800],
]) {
  const file = `@fontsource-variable/${source}/files/${source}-latin-wght-normal.woff2`
  await copy('cosy', name, file, characters, { variationAxes: { wght: { min, max } } })
}
await copy(
  'garden',
  'londrina',
  '@fontsource/londrina-solid/files/londrina-solid-latin-400-normal.woff2',
  characters,
)
const condensed = '@fontsource/barlow-condensed/files/barlow-condensed-latin'
const grease =
  '@fontsource/covered-by-your-grace/files/covered-by-your-grace-latin-400-normal.woff2'
await copy('film', 'edge', `${condensed}-500-normal.woff2`, characters)
await copy('film', 'edge-bold', `${condensed}-600-normal.woff2`, characters)
await copy('film', 'date', '@fontsource/doto/files/doto-latin-900-normal.woff2', characters)
await copy('film', 'pen', grease, characters)

await copy('crt', 'vt323', '@fontsource/vt323/files/vt323-latin-400-normal.woff2', symbols)
const pixel = '@fontsource/fusion-pixel-12px-monospaced-sc/files/fusion-pixel-12px-monospaced-sc'
// With the names of languages, which are listed in every language.
const names = lettersIn(await read('src/text/speech.svelte.ts'))
await copy('crt', 'symbols', `${pixel}-extra-400-normal.woff2`, `${signs}${names}`)
await copy('crt', 'hangul', `${pixel}-korean-400-normal.woff2`, names)
// The other file has all arrows but these.
await copy('crt', 'arrows', `${pixel}-latin-400-normal.woff2`, '↑↓')
