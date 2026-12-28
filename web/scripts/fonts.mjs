// Makes small copies of the fonts of the themes, with only the characters and
// weights that the game uses. Run `pnpm fonts` after changing either, and after
// changing any Chinese text. The licence of all fonts allows this, and stays with the
// copies.
import { readdir, readFile, writeFile } from 'node:fs/promises'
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

for (const [name, wght] of [
  ['besley', { min: 400, max: 900 }],
  ['libre-franklin', { min: 400, max: 800 }],
]) {
  const source = `@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`
  await copy('book', name, source, characters, { variationAxes: { wght } })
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

await copy(
  'book',
  'song',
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
  ['fredoka', 'fredoka', 400, 700],
  ['baloo', 'baloo-2', 400, 800],
]) {
  const file = `@fontsource-variable/${source}/files/${source}-latin-wght-normal.woff2`
  await copy('cosy', name, file, characters, { variationAxes: { wght: { min, max } } })
}
await copy(
  'cosy',
  'happy',
  '@fontsource/zcool-kuaile/files/zcool-kuaile-chinese-simplified-400-normal.woff2',
  await needed('cosy', 'themes/garden/index.ts', 'themes/toybox/index.ts', 'text/plain/zh.ts'),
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
