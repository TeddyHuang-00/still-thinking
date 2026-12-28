// Makes small copies of the fonts of the themes, with only the characters and
// weights that the game uses. Run `pnpm fonts` after changing either, and after
// changing any Chinese text. The licence of all fonts allows this, and stays with the
// copies.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { format } from 'prettier'
import subsetFont from 'subset-font'

const latin = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join('')
const characters = `${latin}\u00a0¥°·×ö–—‘’“”…−`

/** Where a font says who made it and how it is licensed. */
const COPYRIGHT_AND_LICENCE = [0, 13, 14]

const web = new URL('..', import.meta.url)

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
  await copy('book', name, source, characters, { variationAxes: { wght }, noLayoutClosure })
}

/** Every Chinese character in some files. */
async function chinese(...files) {
  const texts = await Promise.all(
    files.map((file) => readFile(new URL(`src/${file}`, web), 'utf8')),
  )
  return [...new Set(texts.join('').match(/[\u3000-\u9fff\uff00-\uffef]/g))].sort().join('')
}

const texts = (await readdir(new URL('src/text', web))).filter((file) => file.startsWith('zh'))
const releases = (await readdir(new URL('src/releases', web))).filter((name) => /^\d+$/.test(name))
const everywhere = [
  ...texts.filter((file) => file !== 'zh-shell.ts').map((file) => `text/${file}`),
  ...releases.map((version) => `releases/${version}/news.ts`),
]

/** The Chinese characters that a theme needs. A test compares the list with the texts. */
async function needed(theme, ...files) {
  const all = await chinese(`themes/${theme}/index.ts`, ...everywhere, ...files)
  console.log(`${theme}: ${[...all].length} Chinese characters`)
  await writeFile(new URL(`src/themes/${theme}/fonts/chinese.txt`, web), `${all}\n`)
  return all
}

/** What the headings of all pages say. Any others are found, too, but fetched a little later. */
const headings = await chinese('../scripts/headings.txt')
/** Words of buttons, notices and dialogs, which may also be in the font for headings. */
const short = await Promise.all(
  texts.map(async (file) => {
    const strings = (await readFile(new URL(`src/text/${file}`, web), 'utf8')).match(
      /'[^'\n]{1,8}'/g,
    )
    return strings?.join('') ?? ''
  }),
)

/** The Chinese characters of all headings, and of what is stamped on a finished board. */
async function captions() {
  const files = texts.map((file) => readFile(new URL(`src/text/${file}`, web), 'utf8'))
  const said = (await Promise.all(files)).join('')
  const stamps = said.match(/\b(?:stamp|hung): '[^'\n]+'|const places[^}]+/g)
  const all = `${headings}${stamps.join('')}`.match(/[\u3000-\u9fff\uff00-\uffef]/g)
  return [...new Set(all)].sort().join('')
}

/**
 * A Chinese font for headings, in three parts, of which a browser fetches only those that
 * it needs. Where several have a character, the last one counts.
 */
async function parts(theme, name, family, weight, source, all) {
  const has = (some) => [...all].filter((character) => some.includes(character)).join('')
  const first = has(headings)
  const second = [...has(short.join(''))].filter((character) => !first.includes(character)).join('')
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
      unicode-range: ${at === 0 ? 'U+3000-9FFF, U+FF00-FFEF' : range.join(', ')};
    }`)
  }
  const css = `/* Made by \`scripts/fonts.mjs\`. */\n\n${faces.join('\n\n')}`
  const style = { parser: 'css', printWidth: 100 }
  await writeFile(new URL(`src/themes/${theme}/fonts/${name}.css`, web), await format(css, style))
}

await parts(
  'book',
  'song',
  'Still Thinking Song',
  '400 900',
  '@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-900-normal.woff2',
  await needed('book'),
)

/** What boards and lines are drawn with, as far as a font has it. */
const drawing = Array.from({ length: 0xa0 }, (_, at) => String.fromCharCode(0x2500 + at)).join('')
const symbols = `${characters}${drawing}←↑→↓⇄▲▼❯⌘★☆`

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
await parts(
  'cosy',
  'happy',
  'Still Thinking Happy',
  'normal',
  '@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2',
  await needed('cosy', 'themes/garden/index.ts', 'themes/toybox/index.ts', 'text/plain/zh.ts'),
)

const condensed = '@fontsource/barlow-condensed/files/barlow-condensed-latin'
const grease =
  '@fontsource/covered-by-your-grace/files/covered-by-your-grace-latin-400-normal.woff2'
await copy('film', 'edge', `${condensed}-500-normal.woff2`, characters)
await copy('film', 'edge-bold', `${condensed}-600-normal.woff2`, characters)
await copy('film', 'date', '@fontsource/doto/files/doto-latin-900-normal.woff2', characters)
await copy('film', 'pen', grease, characters)
// Only captions and stamps are written with a brush, because its characters are large.
const brush = await captions()
await writeFile(new URL('src/themes/film/fonts/brush.txt', web), `${brush}\n`)
await copy(
  'film',
  'brush',
  '@fontsource/long-cang/files/long-cang-chinese-simplified-400-normal.woff2',
  brush,
)

const pixels = '@fontsource/fusion-pixel-12px-monospaced-sc/files/fusion-pixel-12px-monospaced-sc'
await copy('crt', 'vt323', '@fontsource/vt323/files/vt323-latin-400-normal.woff2', symbols)
await copy(
  'crt',
  'pixel',
  `${pixels}-extra-400-normal.woff2`,
  `${await needed('crt', 'text/zh-shell.ts')}${symbols}`,
)
// The other file has all arrows but these.
await copy('crt', 'arrows', `${pixels}-latin-400-normal.woff2`, '↑↓')
