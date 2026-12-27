// Makes small copies of the fonts of the book theme, with only the characters and
// weights that the game uses. Run `pnpm fonts` after changing either, and after
// changing any Chinese text. The licence of all fonts allows this, and stays with the
// copies.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import subsetFont from 'subset-font'

const latin = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join('')
const characters = `${latin}·×ö–—‘’“”…−`

/** Where a font says who made it and how it is licensed. */
const COPYRIGHT_AND_LICENCE = [0, 13, 14]

const web = new URL('..', import.meta.url)

async function copy(name, source, characters, options) {
  const font = await readFile(new URL(`node_modules/${source}`, web))
  const small = await subsetFont(font, characters, {
    targetFormat: 'woff2',
    preserveNameIds: COPYRIGHT_AND_LICENCE,
    ...options,
  })
  await writeFile(new URL(`src/themes/book/fonts/${name}.woff2`, web), small)
  console.log(`${name}: ${font.length} -> ${small.length} bytes`)
}

for (const [name, wght] of [
  ['besley', { min: 400, max: 900 }],
  ['libre-franklin', { min: 400, max: 800 }],
]) {
  const source = `@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`
  await copy(name, source, characters, { variationAxes: { wght } })
}

/** Every Chinese character in some files. */
async function chinese(...files) {
  const texts = await Promise.all(
    files.map((file) => readFile(new URL(`src/${file}`, web), 'utf8')),
  )
  return [...new Set(texts.join('').match(/[\u3000-\u9fff\uff00-\uffef]/g))].sort().join('')
}

const words = (await readdir(new URL('src/text', web))).filter((file) => file.startsWith('zh'))
const song = '@fontsource/noto-serif-sc/files/noto-serif-sc-chinese-simplified-900-normal.woff2'
const needed = await chinese('themes/book/index.ts', ...words.map((file) => `text/${file}`))
console.log(`${[...needed].length} Chinese characters`)
// A test compares this with the texts.
await writeFile(new URL('src/themes/book/fonts/song.txt', web), `${needed}\n`)
await copy('song', song, needed)
