// Draws the pictures that other sites and home screens show for the game, from the icon,
// the fonts and the pieces of the book theme. Run `pnpm brand` after changing those.
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import type { Component } from 'svelte'
import { createServer } from 'vite'
import { fonts } from '../fonts.ts'
import { languages, words, type Language } from './pages/words.ts'

const file = (path: string) => new URL(`../${path}`, import.meta.url)
/** The styles that tell of the fonts of the book theme, with the fonts inside. */
async function faces(name: string): Promise<string> {
  const path = `src/themes/book/${name}.css`
  const folder = path.slice(0, path.lastIndexOf('/') + 1)
  let styles = await readFile(file(path), 'utf8')
  for (const [link, font] of styles.matchAll(/url\(['"]\.\/([^'"]+)['"]\)/g)) {
    const data = await readFile(file(folder + font), 'base64')
    styles = styles.replace(link, `url(data:font/woff2;base64,${data})`)
  }
  return styles
}
const icon = await readFile(file('public/icon.svg'), 'utf8')

const server = await createServer({
  configFile: false,
  root: file('.').pathname,
  server: { middlewareMode: true },
  logLevel: 'error',
  // Styles come along with each piece, because there is no page to collect them.
  plugins: [fonts(), svelte({ configFile: false, compilerOptions: { css: 'injected' } })],
})
const { render } = await server.ssrLoadModule('svelte/server')
const { default: book } = await server.ssrLoadModule('/src/themes/book/index.ts')
const { cssVariables } = await server.ssrLoadModule('/src/themes/variables.ts')
const { readCell } = await server.ssrLoadModule('/src/games/mines/cell.ts')

const styles = new Set<string>()
function piece<Props extends object>(component: Component<Props>, props: Props): string {
  const { head, body } = render(component, { props })
  styles.add(head)
  return body
}

const browser = await chromium.launch()
const page = await browser.newPage()

async function draw(path: string, width: number, height: number, html: string) {
  await page.setViewportSize({ width, height })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file(`public/${path}`).pathname })
}

// Phones round the corners themselves.
const square = icon.replace('rx="6"', '')
await draw(
  'touch-icon.png',
  180,
  180,
  `<style>body { margin: 0 }</style><div style="width:180px">${square}</div>`,
)

// Only the first few games: the rest is for the player to find.
const { minesCell, mergeTile, towerDisk } = book.skins
// Everything here follows the rules, because somebody will check.
const MINES = ['F1000', '22100', '.F111', '..22F', '....G']
const TILES = [
  [1, 3, 0, 0],
  [2, 4, 1, 0],
  [5, 6, 3, 2],
  [10, 8, 7, 4],
]
const DISKS = 6

const grid = <Item>(name: string, rows: Iterable<Item>[], cell: (item: Item) => string) =>
  `<div class="board ${name}" style="--count:${rows.length}">${rows
    .flatMap((row) => Array.from(row, (item) => `<div class="square">${cell(item)}</div>`))
    .join('')}</div>`
const boards = [
  grid('mines', MINES, (letter) => piece(minesCell, { cell: readCell(letter) })),
  grid('merge', TILES, (power) => (power ? piece(mergeTile, { power }) : '')),
  `<div class="board tower"><i></i>${Array.from({ length: DISKS }, (_, at) => {
    const disk = at + 1
    const width = 30 + (disk / DISKS) * 58
    return `<div class="disk" style="width:${width}%">${piece(towerDisk, { disk, tallest: DISKS })}</div>`
  }).join('')}<b></b></div>`,
  `<div class="board icon">${icon.replace('rx="6"', '')}</div>`,
]

const latin = await faces('fonts')
const style = `${latin}
  * { box-sizing: border-box; margin: 0 }
  body { height: 630px; padding: 50px 76px 54px; display: flex; flex-direction: column;
    color: var(--text); font-family: var(--font-body);
    background: var(--edge) left 14px top 0 / 34px 34px repeat-y,
      var(--edge) right 14px top 0 / 34px 34px repeat-y, var(--background) }
  h1 { display: flex; align-items: baseline; font: 900 112px/1.1 var(--font-display);
    letter-spacing: -.02em; white-space: nowrap }
  h1:is(:lang(zh), :lang(ja)) { letter-spacing: .02em }
  h1 i { flex: none; width: 17px; height: 17px; margin-left: 13px; background: currentColor }
  h1 i:nth-of-type(1) { margin-left: 20px; opacity: .35 }
  h1 i:nth-of-type(2) { opacity: .65 }
  p { margin-top: 14px; font-size: 38px; line-height: 1.35; color: var(--text-soft) }
  main { margin-top: auto; display: flex; justify-content: space-between }
  .board { position: relative; width: 250px; height: 250px; border: 4px solid var(--text);
    background: var(--line); display: grid; gap: 1px; overflow: hidden;
    grid-template-columns: repeat(var(--count), 1fr); --cell: calc(242px / var(--count)) }
  .square { position: relative; background: var(--surface) }
  .merge { gap: 6px; padding: 6px; background: var(--background) }
  .merge .square { background: color-mix(in srgb, var(--line) 35%, transparent) }
  .tower { display: flex; flex-direction: column; align-items: center; justify-content: end;
    background: var(--surface); --disk-height: 29px }
  .tower > i { position: absolute; bottom: 0; width: 9px; height: 212px; border-radius: 5px 5px 0 0;
    background: var(--text) }
  .disk { position: relative; height: var(--disk-height) }
  .tower > b { width: 100%; height: 14px; background: var(--text); z-index: 1 }
  .icon { display: block; background: none }
  .icon svg { display: block; width: 100% }`

const letters: Partial<Record<Language, string>> = { zh: 'song', ja: 'mincho', ko: 'myeongjo' }
for (const language of languages) {
  const { default: text } = await server.ssrLoadModule(`/src/text/${language}/index.ts`)
  const font = letters[language]
  const variables = Object.entries(cssVariables(book, book.palettes.light, language)).map(
    ([name, value]) => `${name}:${value}`,
  )
  await draw(
    language === 'en' ? 'preview.png' : `preview-${language}.png`,
    1200,
    630,
    `<!doctype html><html lang="${words[language].tag}"><head>
    <style>${style}${font ? await faces(`fonts/${font}`) : ''}:root { ${variables.join(';')} }</style>
    ${[...styles].join('')}</head>
    <body><h1>${text.title}<i></i><i></i><i></i></h1><p>${text.about.join('<br>')}</p>
    <main>${boards.join('')}</main></body></html>`,
  )
}
await browser.close()
await server.close()
