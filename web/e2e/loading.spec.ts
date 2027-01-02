import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  looks,
  open,
  openMenu,
  pass,
  reload,
  tabsOf,
  test,
  withFiles,
} from './helpers'

/** Something that has moved by itself. */
interface Shift extends PerformanceEntry {
  sources: { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }[]
}

declare global {
  interface Window {
    shifts: Shift[]
  }
}

const theme = (page: Page) => page.locator('html').getAttribute('data-theme')

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('radio', { name }).check({ force: true })
}

test('a theme says how much of it has arrived', async ({ page }) => {
  await open(page)
  let arrive = () => {}
  const arrived = new Promise<void>((resolve) => (arrive = resolve))
  await page.route(/\.webp$/, async (route) => {
    await arrived
    await route.continue()
  })
  await choose(page, 'Toy box')
  await expect(page.getByRole('progressbar', { name: 'Fetching the theme' })).toBeVisible()
  expect(await theme(page)).toBe('book')
  arrive()
  await expect(page.getByRole('progressbar')).toBeHidden()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'toybox')
})

test('everything stays as it is without a connection', async ({ page }) => {
  await open(page)
  await page.route(/\.webp$/, (route) => route.abort())
  await choose(page, 'Toy box')
  await expect(page.getByText('The theme didn’t arrive.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Printout' })).toBeChecked()
  await calm(page)
  expect(await theme(page)).toBe('book')
})

test.describe('a start that is cut off', () => {
  // The page waits a little longer every time.
  test.use({ least: 5000 })

  // Two of these are asked for twice before the page gives up.
  for (const [part, files, times] of [
    ['script', /\/assets\/main-[^/]+\.js$/, 2],
    ['style', /\/assets\/main-[^/]+\.css$/, 2],
    ['theme', /\/assets\/book-[^/]+\.js$/, 6],
    ['worker', /\/assets\/worker-[^/]+\.js$/, 2],
    ['engine', /\/assets\/engine_bg-[^/]+\.wasm$/, 2],
  ] as const)
    test(`begins again by itself without the ${part}`, async ({ page }) => {
      let left: number = times
      await page.route(files, (route) => (left-- > 0 ? route.abort() : route.fallback()))
      await open(page)
      expect(left).toBeLessThan(0)
      expect(await page.evaluate(() => sessionStorage.getItem('still-thinking:tries'))).toBeNull()
    })

  test('waits until there is a connection again', async ({ page, baseURL }) => {
    const script = /\/assets\/main-[^/]+\.js$/
    await page.route(script, (route) => route.abort())
    await page.goto('/')
    let left = 2
    await page.unroute(script)
    await page.route(`${baseURL}/`, (route) => (left-- > 0 ? route.abort() : route.fallback()))
    await expect(page.locator('[data-cell="0"]')).toBeVisible()
    expect(left).toBeLessThan(0)
  })
})

/** Opens a game of whose pages one can't be fetched. */
async function withoutMerge(page: Page) {
  const files = /\/assets\/Merge-[^/]+\.js$/
  await page.route(files, (route) => route.abort())
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: 'This page didn’t arrive' })).toBeVisible()
  await page.unroute(files)
}
const board = (page: Page) => page.getByRole('heading', { name: /Refinery #/ })

test('a game that didn’t arrive says so, and comes after a reload', async ({ page }) => {
  await withoutMerge(page)
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(board(page)).toBeVisible()
})

test('a game that didn’t arrive is fetched again when it is opened again', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'Never fetches a script again that has failed')
  await withoutMerge(page)
  await go(page, 'Minesweeper')
  await go(page, '2048')
  await expect(board(page)).toBeVisible()
})

test('the last wish counts', async ({ page }) => {
  await open(page)
  const held = Promise.withResolvers<void>()
  const pictures = /(wood|felt).*\.webp$/
  await page.route(pictures, async (route) => {
    await held.promise
    await route.continue()
  })
  try {
    // A slow theme script can be superseded before it asks for any pictures.
    await Promise.all([page.waitForRequest(pictures), choose(page, 'Toy box')])
    await page.getByRole('radio', { name: 'Garden' }).check({ force: true })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'garden')
  } finally {
    held.resolve()
  }
  await calm(page)
  expect(await theme(page)).toBe('garden')
})

test('something can be seen before the game arrives', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let arrive = () => {}
  const arrived = new Promise<void>((resolve) => (arrive = resolve))
  await page.route(/assets\/main-.*\.js$/, async (route) => {
    await arrived
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible()
  expect(
    await page
      .locator('#wait i')
      .first()
      .evaluate((dot) => dot.getAnimations().length),
  ).toBe(0)
  arrive()
  await expect(page.locator('[data-cell="0"]')).toBeVisible()
  await expect(page.locator('#wait')).toHaveCount(0)
})

test('with scripts disabled, the loading screen leaves the explanation visible', async ({
  browser,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false })
  try {
    await page.goto('/')
    await expect(page.locator('#wait')).toBeHidden()
    await expect(page.getByText(/It needs JavaScript/)).toBeVisible()
  } finally {
    await page.close()
  }
})

for (const [part, request, action] of [
  ['page', /\/assets\/main-[^/]+\.js$/, 'Try again'],
  ['style', /\/assets\/main-[^/]+\.css$/, 'Try again'],
  ['engine', /\/assets\/engine_bg-[^/]+\.wasm$/, 'Reload'],
] as const) {
  test(`a stalled ${part} offers a retry but can still finish on its own`, async ({ page }) => {
    const held = Promise.withResolvers<void>()
    await page.route(request, async (route) => {
      await held.promise
      await route.fallback()
    })
    const again = page.getByRole('button', { name: action })
    try {
      await page.goto('/', { waitUntil: 'commit' })
      if (part !== 'engine') {
        await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible()
      } else {
        await expect(page.locator('main').getByText('Thinking…')).toBeVisible()
      }
      await expect(again).toBeHidden()
      await page.evaluate(() => window.pass(15_000))
      await expect(again).toBeVisible()
      // A render-blocking stylesheet can leave a button in the DOM with no frame to tap.
      await again.click({ trial: true })
      expect(await page.evaluate(() => sessionStorage.getItem('still-thinking:tries'))).toBeNull()
    } finally {
      held.resolve()
    }
    await expect(cell(page, 0)).toBeVisible()
    await expect(again).toBeHidden()
  })
}

test('retrying a stalled Chinese page keeps the saved board', async ({ page }) => {
  await open(page)
  await cell(page, 20).click()
  await expect(cell(page, 20)).toHaveAccessibleName(/clear/)
  await calm(page)
  const held = Promise.withResolvers<void>()
  await page.route(
    /\/assets\/main-[^/]+\.js$/,
    async (route) => {
      await held.promise
      await route.abort()
    },
    { times: 1 },
  )
  try {
    await page.goto('/zh/', { waitUntil: 'commit' })
    await expect(page.getByRole('status', { name: '正在载入' })).toBeVisible()
    await page.evaluate(() => window.pass(15_000))
    await page.getByRole('button', { name: '重试' }).click()
    await expect(cell(page, 20)).toHaveAccessibleName(/空地/)
  } finally {
    held.resolve()
  }
})

test('whatever opens on top of the page is there before anybody asks', async ({
  page,
  isMobile,
}) => {
  const asked: string[] = []
  page.on('request', (request) => {
    // The music comes in its own time.
    if (!/\/(band|cues)-/.test(request.url())) asked.push(request.url())
  })
  await open(page)
  await loadSave(page, busyGame({}))
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Arrows' })).toBeVisible()
  // As a player who comes back, with everything to fetch from the start.
  asked.length = 0
  await reload(page)
  await page.waitForFunction(() => performance.getEntriesByName('all here').length > 0)
  const known = asked.length
  expect(known).toBeGreaterThan(0)
  asked.length = 0
  const shut = async () => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  for (const name of ['Language', 'Feedback', 'Log']) {
    await page.getByRole('button', { name, exact: true }).click()
    await expect(page.getByRole('dialog', { name })).toBeVisible()
    await shut()
  }
  for (const tab of tabsOf(isMobile)) {
    await openMenu(page, tab)
    await shut()
  }
  await calm(page)
  expect(asked.filter((url) => !url.endsWith('?rest'))).toEqual([])
})

/**
 * Lets parts of the game arrive one after the other, and the page draw in between. Fonts
 * come only when they are let through, which is the last that can happen.
 */
async function trickle(page: Page) {
  let letThrough = () => {}
  const fonts = new Promise<void>((resolve) => (letThrough = resolve))
  let before = Promise.resolve()
  await page.route(/\/assets\//, async (route) => {
    if (route.request().url().endsWith('.woff2')) await fonts
    before = before.then(async () => {
      const [response] = await Promise.all([route.request().response(), route.continue()])
      await response?.finished()
      await page.evaluate(async () => {
        if (!document.querySelector('[data-cell]')) return
        for (let frames = 0; frames < 4; frames++) await window.frame()
      })
    })
    await before
  })
  return letThrough
}

for (const [look, width, selector] of [
  ['novel', 1440, '[data-cell="0"]'],
  ['terminal', 390, '.rulers i.row'],
  ['research', 1440, '.board.mines .bar'],
] as const) {
  test(`the first Minesweeper layout already fits its column, ${look}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript((selector) => {
      const watch = new MutationObserver(() => {
        const target = document.querySelector(selector)
        if (!target) return
        watch.disconnect()
        requestAnimationFrame(() => {
          const left = document.querySelector(selector)!.getBoundingClientRect().left
          performance.mark('first-column', { detail: left })
        })
      })
      watch.observe(document, { childList: true, subtree: true })
    }, selector)
    await open(page, `/?theme=${look}`, { save: busyGame() })
    const { first, current } = await page
      .locator(selector)
      .first()
      .evaluate((element) => ({
        first: (performance.getEntriesByName('first-column')[0] as PerformanceMark).detail,
        current: element.getBoundingClientRect().left,
      }))
    expect(current).toBeCloseTo(first, 0)
  })
}

test.describe('on a slow connection', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Only Chromium tells what moves')

  for (const look of looks) {
    for (const width of [1440, 390]) {
      test(`nothing jumps when more of the game arrives, ${look} ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.addInitScript(() => {
          window.shifts = []
          new PerformanceObserver((list) => {
            window.shifts.push(...(list.getEntries() as Shift[]))
          }).observe({ type: 'layout-shift' })
          // From when the board has settled.
          const board = new MutationObserver(async () => {
            if (!document.querySelector('[data-cell]')) return
            board.disconnect()
            for (let frames = 0; frames < 4; frames++) await window.frame()
            performance.mark('settled')
          })
          board.observe(document, { childList: true, subtree: true })
        })
        await open(page, `/?theme=${look}`)
        await loadSave(page, busyGame({ owned: { plug: 1, surge: 1, queue: 1 } }))
        const letFontsThrough = await trickle(page)
        await page.reload()
        await calm(page, /\.woff2$/)
        // Most themes had better wait for theirs.
        await expect(page.locator('[data-cell]').first()).toBeVisible({ visible: look === 'book' })
        letFontsThrough()
        await calm(page)
        // The last part has arrived by now, but the page may not have been seen with it yet.
        await page.unrouteAll({ behavior: 'wait' })
        await expect(page.getByRole('heading', { name: 'Queue' })).toBeAttached()
        await expect(page.getByRole('group', { name: /^Turbo/ }).first()).toBeAttached()
        const jumps = await page.evaluate(async () => {
          await document.fonts.ready
          for (let frames = 0; frames < 2; frames++) await window.frame()
          const [settled] = performance.getEntriesByName('settled')
          // Letters that stand in for others are a little wider or narrower.
          const far = (one: number, other: number) => Math.abs(one - other) > 24
          return window.shifts
            .filter(({ startTime }) => startTime > settled!.startTime)
            .flatMap(({ sources }) => sources)
            .filter(({ previousRect: a, currentRect: b }) => far(a.x, b.x) || far(a.y, b.y))
            .map(({ node }) => (node instanceof Element ? node : node?.parentElement)?.className)
        })
        expect(jumps).toEqual([])
      })
    }
  }
})

test('a theme does without its fonts if they take too long', async ({ page }) => {
  await open(page)
  await page.route(/\.woff2$/, () => {})
  // Firefox isn't through with a page before its fonts are there.
  await page.goto('/?theme=film', { waitUntil: 'domcontentloaded' })
  await calm(page, /\.woff2$/)
  await expect(page.locator('[data-cell]')).toHaveCount(0)
  await page.evaluate(() => window.pass(1500))
  await expect(page.locator('[data-cell]').first()).toBeVisible()
})

test.describe('with a cache of its own', () => {
  test.use({ serviceWorkers: 'allow' })

  /** What has been kept, and what still has to be. */
  const files = (page: Page) =>
    page.evaluate(async () => {
      const files = await (await caches.open('still-thinking:files')).keys()
      const pages = await (await caches.open('still-thinking:pages')).keys()
      const kept = files.map(({ url }) => url)
      const fetched = performance.getEntriesByType('resource').map(({ name }) => name)
      return {
        wasm: kept.some((url) => url.endsWith('.wasm')),
        pages: pages.length,
        missing: fetched.filter((url) => url.includes('/assets/') && !kept.includes(url)),
      }
    })

  test('files are kept that were on their way before there was a cache', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'firefox', 'Has no cache as long as a test holds files back')
    let arrive = () => {}
    const kept = new Promise<void>((resolve) => (arrive = resolve))
    await page.route(/\/assets\/Menu-[^/]+\.js$/, async (route) => {
      await kept
      await route.fallback()
    })
    const menu = page.waitForRequest(/\/assets\/Menu-[^/]+\.js$/)
    await page.goto('/')
    await menu
    await page.evaluate(() => window.pass(3000))
    await expect.poll(async () => (await files(page)).wasm).toBe(true)
    const names = () =>
      page.evaluate(async () => {
        const files = await (await caches.open('still-thinking:files')).keys()
        return files.map(({ url }) => url).filter((url) => /\/Menu-[^/]+\.js$/.test(url)).length
      })
    expect(await names()).toBe(0)
    arrive()
    await expect.poll(names).toBe(1)
  })

  test('a temporary server failure still opens the cached page', async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(
      browserName !== 'chromium',
      'Only Chromium can intercept network requests from a service worker',
    )
    await open(page)
    await pass(page, 3)
    await expect.poll(() => files(page)).toEqual({ wasm: true, pages: 1, missing: [] })
    let unavailable = false
    await context.route('**/?temporarily-down', (route) => {
      unavailable = Boolean(route.request().serviceWorker())
      return route.fulfill({ status: 503, body: 'Temporarily unavailable' })
    })
    await page.goto('/?temporarily-down')
    await expect(cell(page, 0)).toBeVisible()
    expect(unavailable).toBe(true)
  })

  test('the game opens without a connection', async ({ page, context, browserName }) => {
    test.skip(
      !!process.env.SLOW && browserName === 'firefox',
      'Has no cache as long as a test holds files back',
    )
    await open(page)
    // Not while the game is still arriving.
    await pass(page, 3)
    await expect.poll(() => files(page)).toEqual({ wasm: true, pages: 1, missing: [] })
    await context.setOffline(true)
    const asked: string[] = []
    page.on('requestfailed', (request) => asked.push(request.url()))
    await page.reload()
    await expect(page.locator('[data-cell="0"]')).toBeVisible()
    expect(asked.filter((url) => url.includes('/assets/'))).toEqual([])
  })
})

test('the first game is playable when the browser blocks preference storage', async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ['localStorage', 'sessionStorage']) {
      Object.defineProperty(window, key, {
        get() {
          throw new DOMException('Storage is blocked', 'SecurityError')
        },
      })
    }
  })
  // The usual setup writes preferences too. Come in as a new player.
  await page.goto('/')
  const cards = page.getByRole('dialog', { name: 'Minesweeper' })
  await expect(cards).toBeVisible()
  await cards.getByRole('button', { name: 'Let’s play' }).click()
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
})

test('bad preferences do not block the next visit', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('still-thinking:ground', '{')
    localStorage.setItem('still-thinking:theme', '__proto__')
    sessionStorage.setItem('still-thinking:builds', 'ouch')
  })
  await open(page)
  await expect(cell(page, 0)).toBeVisible()
})

test('a missing WebAssembly download can be retried without a crash report', async ({ page }) => {
  const binary = /\/assets\/engine_bg-[^/]+\.wasm$/
  await page.route(binary, (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Check your connection')
  await page.unroute(binary)
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page.getByRole('dialog', { name: 'Minesweeper' })).toBeVisible()
})

for (const width of [390, 640, 768, 1440]) {
  test(`the Log arrives without moving the language button at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route(/\/assets\/worker-[^/]+\.js$/, async (route) => {
      await held
      await route.fallback()
    })
    const language = page.getByRole('button', { name: 'Language', exact: true })
    const position = () =>
      language.evaluate((button) => {
        const { x, y } = button.getBoundingClientRect()
        return { x, y }
      })
    const copied = width === 390 || width === 768
    if (copied) await withFiles(page)
    const opening = open(page, '/', { save: busyGame(), copied })
    let before
    try {
      await expect(language).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      before = await position()
    } finally {
      release()
      await opening
    }
    await expect(page.getByRole('button', { name: 'Log', exact: true })).toBeVisible()
    if (copied)
      await expect(page.getByRole('button', { name: /^Copied to mine\.txt/ })).toBeVisible()
    const after = await position()
    expect(after.x).toBeCloseTo(before.x, 0)
    expect(after.y).toBeCloseTo(before.y, 0)
  })
}

test('an engine that never arrives leaves a retry after the theme has appeared', async ({
  page,
}) => {
  await page.goto('/icon.svg')
  await page.evaluate(() => sessionStorage.setItem('still-thinking:tries', '5'))
  let release = () => {}
  const pending = new Promise<void>((resolve) => (release = resolve))
  const worker = /\/assets\/worker-[^/]+\.js$/
  await page.route(worker, async (route) => {
    await pending
    await route.abort()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible()
  release()
  await expect(page.getByRole('alert')).toContainText('Check your connection')
  expect(await page.evaluate(() => sessionStorage.getItem('still-thinking:tries'))).toBe('5')
  await page.unroute(worker)
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page.getByRole('dialog', { name: 'Minesweeper' })).toBeVisible()
  expect(await page.evaluate(() => sessionStorage.getItem('still-thinking:tries'))).toBeNull()
})

test('an interrupted start offers a manual retry', async ({ page }) => {
  const script = /\/assets\/main-[^/]+\.js$/
  await page.route(script, (route) => route.abort())
  await page.goto('/')
  const retry = page.getByRole('button', { name: 'Try again' })
  await expect(retry).toBeVisible()
  await page.unroute(script)
  await retry.click()
  await expect(page.getByRole('dialog', { name: 'Minesweeper' })).toBeVisible()
})
