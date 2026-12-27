// Draws the pictures that other sites and home screens show for the game, from the
// icon, the fonts and the icons of the pages. Run `pnpm brand` after changing those.
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const file = (path) => new URL(`../${path}`, import.meta.url)
const icon = await readFile(file('public/icon.svg'), 'utf8')
const font = await readFile(file('src/themes/book/fonts/besley.woff2'), 'base64')

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' })
const { pageIcons } = await server.ssrLoadModule('/src/ui/icons.ts')
const { default: book } = await server.ssrLoadModule('/src/themes/book/index.ts')
await server.close()
const { background, text, textSoft, line, games } = book.palettes.light

const browser = await chromium.launch()
const page = await browser.newPage()

async function draw(path, width, height, html) {
  await page.setViewportSize({ width, height })
  await page.setContent(`<style>
    @font-face { font-family: Besley; font-weight: 400 900; src: url(data:font/woff2;base64,${font}) }
    body { margin: 0; font-family: Besley; background: ${background}; color: ${text} }
  </style>${html}`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: file(`public/${path}`).pathname })
}

// Phones round the corners themselves.
const square = icon.replace('rx="6"', '')
await draw('touch-icon.png', 180, 180, `<div style="width:180px">${square}</div>`)

// Only the first few: the rest is for the player to find.
const known = ['mines', 'merge', 'tower']
const tile = 'width:58px;height:58px;padding:26px;'
const tiles = known
  .map((game) => [game, games[game]])
  .map(
    ([game, { accent, onAccent }]) => `<svg viewBox="0 0 24 24" style="${tile}
    background:${accent};fill:none;stroke:${onAccent};stroke-width:1.8;stroke-linecap:round;
    stroke-linejoin:round"><path d="${pageIcons[game]}"/></svg>`,
  )
await draw(
  'preview.png',
  1200,
  630,
  `<div style="box-sizing:border-box;height:630px;padding:84px 80px 80px;display:flex;
    flex-direction:column;border:14px solid ${text}">
    <div style="font-weight:900;font-size:112px;line-height:1;letter-spacing:-.02em;
      white-space:nowrap">Still Thinking<span style="display:inline-flex;gap:14px;margin-left:20px">
      ${'<i style="width:18px;height:18px;background:currentColor"></i>'.repeat(3)}</span></div>
    <div style="margin-top:34px;font-size:38px;color:${textSoft}">Small puzzles for while the AI thinks.<br>
      Or let the agents solve them.</div>
    <div style="margin-top:auto;display:flex;gap:42px">${tiles.join('')}
      ${`<div style="${tile}border:3px dashed ${line};margin:-3px"></div>`.repeat(3)}</div>
  </div>`,
)
await browser.close()
