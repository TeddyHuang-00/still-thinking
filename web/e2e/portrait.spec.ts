import { expect } from '@playwright/test'
import { calm, open, openMenu, still, test } from './helpers'

for (const start of ['direct', 'menu']) {
  test(`a stream without WebGL skips the animation downloads, ${start}`, async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
        return kind.startsWith('webgl') ? null : original.call(this, kind)
      } as typeof original
    })
    const files: string[] = []
    page.on('request', (request) => {
      if (/\/(?:puppet_bg|atlas|rig|sheets)-/.test(request.url())) files.push(request.url())
    })
    if (start === 'direct') await open(page, '/?theme=stream')
    else {
      await open(page)
      await openMenu(page, 'Look')
      await page.getByRole('radio', { name: 'Livestream', exact: true }).check({ force: true })
      await page.getByRole('button', { name: 'Close' }).click()
    }
    await expect(page.locator('aside .actor img')).toBeVisible()
    await expect(page.locator('aside .words')).not.toBeEmpty()
    await calm(page)
    expect(files).toEqual([])
  })
}

test.describe('a high-density screen', () => {
  test.use({ deviceScaleFactor: 2, viewport: { width: 1440, height: 900 } })

  test('switching to reduced motion cancels a late high-resolution download', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'firefox', 'A portrait alone needs no larger sheet')
    await page.addInitScript(() => {
      const fetch = window.fetch
      window.fetch = (input, options) => {
        if (!/\/atlas-fine-/.test(String(input))) return fetch(input, options)
        // Hold the transfer until the page gives it up.
        document.body.dataset.quality = 'pending'
        return new Promise<Response>((_, reject) => {
          options?.signal?.addEventListener('abort', () => {
            document.body.dataset.quality = 'cancelled'
            reject(options.signal?.reason)
          })
        })
      }
    })
    await page.goto('/?theme=novel')
    const body = page.locator('body')
    await expect(body).toHaveAttribute('data-quality', 'pending')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(page.locator('aside .actor img')).toBeVisible()
    await expect(body).toHaveAttribute('data-quality', 'cancelled')
    await expect(page.locator('aside .words')).not.toBeEmpty()
  })
})

test('a late animation cannot replace a requested portrait', async ({ page }) => {
  const waiting = Promise.withResolvers<void>()
  const sent = Promise.withResolvers<void>()
  // The visual novel loads the speech clock even on Firefox without WebGL.
  const speechOnly = test.info().project.name === 'firefox'
  const asset = speechOnly ? /\/puppet_bg-.*\.wasm$/ : /\/atlas-.*\.avif$/
  await page.route(asset, async (route) => {
    sent.resolve()
    await waiting.promise
    await route.continue().catch(() => {})
  })
  // open() waits for every download, including the one we are holding here.
  await page.goto(speechOnly ? '/?theme=novel' : '/?theme=stream')
  await sent.promise
  await page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    await expect(page.locator('aside .actor img')).toBeVisible()
    await expect(page.locator('aside .words .rest')).toBeEmpty()
  } finally {
    waiting.resolve()
  }
  await still(page)
  await expect(page.locator('aside .actor img')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await calm(page)
  await expect(page.locator('aside .actor :is(canvas, img)').first()).toBeVisible()
  if (test.info().project.name === 'desktop')
    await expect(page.locator('.actor canvas')).toBeVisible()
  await expect(page.locator('aside .words')).not.toBeEmpty()
  await expect(page.locator('.actor')).toHaveCount(1)
})

for (const [theme, host, path, greeting] of [
  ['novel', 'claudia', '/', 'My lines didn’t load.'],
  ['stream', 'whale', '/zh/', '台词没加载出来'],
] as const) {
  test(`${theme} can improvise when a host’s lines are missing`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const send = Promise.withResolvers<void>()
    await page.route(`**/assets/${host}-*.js`, async (route) => {
      await send.promise
      await route.abort('failed')
    })
    const opening = open(page, `${path}?theme=${theme}`)
    const words = page.locator('aside .words').first()
    const more = page.locator(theme === 'novel' ? 'aside .next' : 'aside .poke').first()
    try {
      await expect(page.locator('aside .actor img')).toBeVisible()
      if (theme === 'novel') {
        await expect(more).toBeDisabled()
        await expect(words).toHaveText('Thinking…')
      }
    } finally {
      send.resolve()
      await opening
    }
    await expect(words).toContainText(greeting)
    for (let turn = 0; turn < 2; turn++) {
      const last = await words.textContent()
      await more.click()
      await expect(words).not.toHaveText(last!)
      await expect(words).not.toBeEmpty()
    }
  })
}

for (const theme of ['stream', 'novel']) {
  test(`${theme} downloads the small drawings first and sharpens a larger view`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const drawings = new Set<string>()
    page.on('request', (request) => {
      const file = /\/(atlas(?:-small|-fine)?)-[^/]*\.avif$/.exec(request.url())
      if (file) drawings.add(file[1]!)
    })
    await open(page, `/?theme=${theme}`)
    const host = page.locator('aside .actor')
    await expect(host.locator('canvas, img').first()).toBeVisible()
    await still(page)
    if (await host.locator('img').count()) {
      // A browser without WebGL should go straight to the portrait.
      expect([...drawings]).toEqual([])
      return
    }
    expect([...drawings]).toEqual(['atlas-small'])
    await page.setViewportSize({ width: 1440, height: 900 })
    await still(page)
    await expect(host.locator('canvas').first()).toBeVisible()
    const name = theme === 'stream' ? 'Enlarge host' : 'Hide the page'
    await page.getByRole('button', { name }).click()
    await expect(page.locator('dialog .actor canvas').first()).toBeVisible()
    await expect.poll(() => [...drawings]).toEqual(['atlas-small', 'atlas'])
    await page.keyboard.press('Escape')
    await expect(host.locator('canvas').first()).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await still(page)
    expect([...drawings]).toEqual(['atlas-small', 'atlas'])
  })

  for (const mode of ['save data', 'slow connection', 'reduced motion']) {
    test(`${theme} keeps the dialogue without downloading the rig on ${mode}`, async ({ page }) => {
      if (mode === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' })
      else
        await page.addInitScript((saveData) => {
          Object.defineProperty(navigator, 'connection', {
            value: { saveData, effectiveType: saveData ? '4g' : '3g' },
          })
        }, mode === 'save data')
      const downloads: string[] = []
      page.on('request', (request) => {
        if (/\/(?:puppet_bg|atlas|props|sheets|rig)[-.]/.test(request.url())) {
          downloads.push(request.url())
        }
      })
      await open(page, `/?theme=${theme}`)
      await expect(page.locator('aside .words').first()).not.toBeEmpty()
      await still(page)
      expect(downloads).toEqual([])
      const picture = page.locator('aside .actor img')
      await expect(picture).toBeVisible()
      await expect
        .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0)
      await expect(page.locator('.actor canvas')).toHaveCount(0)
      await expect(page.locator('aside .words .rest').first()).toBeEmpty()
    })
  }
}
