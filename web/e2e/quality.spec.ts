import { gzipSync } from 'node:zlib'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { busyGame, cell, go, loadSave, open } from './helpers'

const pages = ['Minesweeper', '2048', 'Hanoi', 'Editions']

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility faults, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await open(page)
    await cell(page, 27).click()
    await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    await loadSave(page, busyGame())
    for (const name of pages) {
      await go(page, name)
      await expect(page.locator('main h2')).toBeVisible()
      expect((await new AxeBuilder({ page }).analyze()).violations, name).toEqual([])
    }
    await page.getByRole('button', { name: 'Backup' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.waitForTimeout(300)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  })
}

test('works in a theme that has nothing to do with paper', async ({ page }) => {
  await open(page, '/?theme=plain')
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await expect(page.getByRole('button', { name: 'Dark' })).toBeVisible()
  await loadSave(page, busyGame())
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: '2048 No. 1' })).toBeVisible()
  await go(page, 'Hanoi')
  await expect(page.getByRole('heading', { name: 'Tower of Hanoi No. 1' })).toBeVisible()
})

test('the chosen edition is remembered', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Night edition' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Day edition' })).toBeVisible()
})

test('never scrolls sideways, even on the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await open(page)
  // Measured from the screen, because phones widen the page to fit what sticks out.
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - 320)
  for (const size of ['Small', 'Medium', 'Large']) {
    await page.getByText(size).click()
    await expect(page.getByRole('radio', { name: size })).toBeChecked()
    expect(await overflow(), size).toBeLessThanOrEqual(0)
  }
  await loadSave(page, busyGame({ stock: { ore: 123_456, alloy: 98_765.4, hours: 0.0123 } }))
  for (const name of pages) {
    await go(page, name)
    await expect(page.locator('main h2')).toBeVisible()
    expect(await overflow(), name).toBeLessThanOrEqual(0)
  }
})

test('the first load is under 300 kB', async ({ page }) => {
  const sizes: Promise<number>[] = []
  page.on('response', (response) => {
    sizes.push(response.body().then((body) => gzipSync(body).length))
  })
  await open(page)
  await page.waitForLoadState('networkidle')
  const total = (await Promise.all(sizes)).reduce((sum, size) => sum + size, 0)
  console.log(`first load: ${Math.round(total / 1000)} kB gzipped`)
  expect(total).toBeLessThan(300_000)
})
