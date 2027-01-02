import { expect } from '@playwright/test'
import { calm, open, still, test } from './helpers'

test('a late animation cannot replace a requested portrait', async ({ page }) => {
  const waiting = Promise.withResolvers<void>()
  const sent = Promise.withResolvers<void>()
  await page.route(/\/atlas-.*\.avif$/, async (route) => {
    sent.resolve()
    await waiting.promise
    await route.continue().catch(() => {})
  })
  // open() waits for every download, including the one we are holding here.
  await page.goto('/?theme=stream')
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
    expect([...drawings]).toEqual(['atlas-small'])

    // Firefox without a GPU has already switched to a portrait.
    if (await host.locator('img').count()) return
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
