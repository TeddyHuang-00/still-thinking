import { gzipSync } from 'node:zlib'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { cell, open } from './helpers'

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility faults, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await open(page)
    await cell(page, 27).click()
    await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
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
  for (const size of ['Small', 'Medium', 'Large']) {
    await page.getByText(size).click()
    await expect(page.getByRole('radio', { name: size })).toBeChecked()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, size).toBeLessThanOrEqual(0)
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
