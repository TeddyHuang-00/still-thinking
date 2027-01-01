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

for (const theme of ['stream', 'novel']) {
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
