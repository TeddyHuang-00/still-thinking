import { expect, test, type Page } from '@playwright/test'
import { busyGame, cell, loadSave, open } from './helpers'

test.use({ viewport: { width: 1440, height: 900 } })

const height = (page: Page, name: string) =>
  page.locator(name).evaluate((element) => element.getBoundingClientRect().height)

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(isMobile, 'only where there is room for it')
  await open(page, '/?theme=editor')
  await loadSave(page, busyGame())
})

test('the editor is one window that never scrolls as a whole', async ({ page }) => {
  for (const name of ['Minesweeper', '2048', 'Hanoi']) {
    await page.locator('nav').getByRole('button', { name }).click()
    await expect(page.locator('main h2').first()).toBeVisible()
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollHeight,
      client: document.documentElement.clientHeight,
    }))
    expect(scroll, name).toBeLessThanOrEqual(client)
  }
})

test('a pane stays folded away until the player wants it back', async ({ page }) => {
  const fold = (name: string) => page.getByRole('button', { name, exact: true, expanded: true })
  await expect(page.getByRole('heading', { name: 'Tools' })).toBeVisible()
  await fold('Extensions').click()
  await expect(page.getByRole('heading', { name: 'Tools' })).toBeHidden()
  const before = await height(page, '.explorer')
  await fold('Explorer').click()
  expect(await height(page, '.explorer')).toBeLessThan(before / 2)

  await page.reload()
  await expect(cell(page, 0)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tools' })).toBeHidden()
  // The icons beside them do the same.
  await page.locator('.bar').getByRole('button', { name: 'Extensions' }).click()
  await expect(page.getByRole('heading', { name: 'Tools' })).toBeVisible()
})

test('files open pages, and the output stays hidden once it was', async ({ page }) => {
  await page.locator('.explorer .file', { hasText: 'Hanoi' }).click()
  await expect(page.getByRole('heading', { name: /Hanoi/ })).toBeVisible()
  const output = page.getByRole('log')
  await expect(output).toBeVisible()
  await page.getByRole('button', { name: 'Hide the output' }).click()
  await expect(output).toBeHidden()
  await page.reload()
  await expect(page.getByRole('heading', { name: /Hanoi/ })).toBeVisible()
  await expect(output).toBeHidden()
})

test('style and colours are two choices, and the colours follow the device', async ({ page }) => {
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-style', 'panels')
  await expect(root).toHaveAttribute('data-mode', 'light')
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Menu' }).getByRole('button', { name: 'Look' }).click()
  await page.getByRole('radio', { name: 'Islands' }).check({ force: true })
  await expect(root).toHaveAttribute('data-style', 'islands')
  await expect(root).toHaveAttribute('data-mode', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveAttribute('data-mode', 'dark')

  await page.getByRole('radio', { name: 'Light' }).check({ force: true })
  await page.reload()
  await expect(cell(page, 0)).toBeVisible()
  await expect(root).toHaveAttribute('data-style', 'islands')
  await expect(root).toHaveAttribute('data-mode', 'light')
})
