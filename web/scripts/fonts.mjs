// Makes small copies of the fonts of the book theme, with only the characters and
// weights that the game uses. Run `pnpm fonts` after changing either. The licence
// of both fonts allows this, and stays with the copies.
import { readFile, writeFile } from 'node:fs/promises'
import subsetFont from 'subset-font'

const latin = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join('')
const characters = `${latin}·×–—‘’“”…−`

/** Where a font says who made it and how it is licensed. */
const COPYRIGHT_AND_LICENCE = [0, 13, 14]

for (const [name, wght] of [
  ['besley', { min: 400, max: 900 }],
  ['libre-franklin', { min: 400, max: 800 }],
]) {
  const source = new URL(
    `../node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`,
    import.meta.url,
  )
  const font = await readFile(source)
  const small = await subsetFont(font, characters, {
    targetFormat: 'woff2',
    preserveNameIds: COPYRIGHT_AND_LICENCE,
    variationAxes: { wght },
  })
  await writeFile(new URL(`../src/themes/book/fonts/${name}.woff2`, import.meta.url), small)
  console.log(`${name}: ${font.length} -> ${small.length} bytes`)
}
