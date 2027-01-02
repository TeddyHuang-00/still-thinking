// After pnpm build, run node scripts/measure.ts with Playwright's Chromium installed.
// Timings vary with the machine. Only the transfer budget is an automated check.
import { once } from 'node:events'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import { chromium, type Browser } from '@playwright/test'
import fixture from '../../crates/engine/tests/saves/v8-guests.json' with { type: 'json' }
import { games, guests } from '../src/engine/games.ts'

const dist = new URL('../dist/', import.meta.url)
const types: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  wasm: 'application/wasm',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  png: 'image/png',
  avif: 'image/avif',
  webp: 'image/webp',
}

// Vite preview serves uncompressed WebAssembly. At these speeds the difference
// is several seconds. Serve only the built page, its icons and assets on loopback.
const paths = [
  '/index.html',
  '/icon.svg',
  '/touch-icon.png',
  ...readdirSync(new URL('assets/', dist)).map((name) => '/assets/' + name),
]
function resource(name: string) {
  const raw = readFileSync(new URL(name.slice(1), dist))
  const compressed = gzipSync(raw)
  const zip = /\.(html|js|css|wasm|svg)$/.test(name)
  return { body: zip ? compressed : raw, zip, bytes: compressed.length }
}

// Keep compression work outside the measured visits.
const files = new Map(paths.map((path) => [path, resource(path)]))
const server = createServer((request, response) => {
  const path = request.url?.split('?')[0]
  const name = path === '/' ? '/index.html' : path
  const file = name && files.get(name)
  if (!file) {
    response.writeHead(404).end()
    return
  }
  response
    .writeHead(200, {
      'Content-Type': types[name.split('.').at(-1)!] ?? 'application/octet-stream',
      'Content-Length': file.body.length,
      'Cache-Control': 'public, max-age=3600',
      ...(file.zip && { 'Content-Encoding': 'gzip' }),
    })
    .end(file.body)
})

interface Visit {
  theme?: 'book' | 'stream'
  saveData?: boolean
  slow?: boolean
  language?: string
}

const cases: Visit[] = [
  { saveData: true },
  { theme: 'book', saveData: true },
  { theme: 'stream', saveData: true },
  { theme: 'stream' },
  { slow: true },
  { slow: true, language: 'ja-JP' },
  { slow: true, theme: 'stream' },
]

// A busy game without the helpers changing the board under observation.
function returning(origin: string, theme: string) {
  const game = structuredClone(fixture.sample)
  game.helpers.on.fill(false)
  game.feats.got.push('reskin')
  game.clock = Date.now()
  const value = JSON.stringify({ version: fixture.version, game })
  const store = {
    name: 'saves',
    records: [{ key: 'current', value }],
    indexes: [],
    autoIncrement: false,
  }
  const settings = {
    theme,
    file: '["0","1"]',
    met: JSON.stringify([...games, ...guests]),
  }
  const localStorage = Object.entries(settings).map(([id, value]) => ({
    name: 'still-thinking:' + id,
    value,
  }))
  const indexedDB = [{ name: 'still-thinking', version: 1, stores: [store] }]
  return { cookies: [], origins: [{ origin, localStorage, indexedDB }] }
}

/** Measure the time to the first visible square and 5.2 seconds of play thereafter. */
async function visit(browser: Browser, origin: string, trial: Visit) {
  const { theme, saveData = false, slow = false, language = 'en-US' } = trial
  const page = await browser.newPage({
    locale: language,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block',
    storageState: theme && returning(origin, theme),
  })
  try {
    await page.addInitScript((value) => Object.defineProperty(navigator, 'connection', { value }), {
      saveData,
      effectiveType: slow ? '2g' : '4g',
    })
    const client = await page.context().newCDPSession(page)
    await client.send('Network.enable')
    await client.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: slow ? 400 : 150,
      downloadThroughput: slow ? 50_000 : 200_000,
      uploadThroughput: slow ? 25_000 : 90_000,
    })
    await client.send('Emulation.setCPUThrottlingRate', { rate: slow ? 6 : 4 })
    const seen = new Set<string>()
    let loads = 0
    page.on('response', (response) => seen.add(new URL(response.url()).pathname))
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) loads++
    })
    const start = performance.now()
    await page.goto(origin, { waitUntil: 'commit' })
    await page.locator('[data-cell]').first().waitFor({ timeout: 60_000 })
    const board = Math.round(performance.now() - start)
    const frames = await page.evaluate(async () => {
      const from = performance.now()
      let last = from
      const gaps: number[] = []
      do {
        const now = await new Promise<number>((accept) => requestAnimationFrame(accept))
        if (now > last) gaps.push(now - last)
        last = now
      } while (last - from < 5200)
      gaps.sort((a, b) => a - b)
      return {
        p95: Math.round(gaps[Math.floor(gaps.length * 0.95)]!),
        longest: Math.round(gaps.at(-1)!),
      }
    })
    // Match the budget check, including gzipping already compressed images and fonts.
    let bytes = 0
    for (const path of seen) {
      const file = files.get(path === '/' ? '/index.html' : path)
      if (!file) throw new Error('Missing built file ' + path)
      bytes += file.bytes
    }
    return {
      theme: theme ?? 'new',
      saveData,
      slow,
      language,
      board,
      loads,
      files: seen.size,
      bytes,
      animatedHost: [...seen].some((path) => /\/puppet.*\.wasm$/.test(path)),
      ...frames,
    }
  } finally {
    await page.close()
  }
}

const browser = await chromium.launch()
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('No preview port')
  const origin = 'http://127.0.0.1:' + address.port
  for (let run = 1; run <= 3; run++) {
    for (const trial of cases) {
      const metrics = await visit(browser, origin, trial)
      console.log(JSON.stringify({ run, ...metrics }))
    }
  }
} finally {
  server.close()
  server.closeAllConnections()
  await browser.close()
}
