import { expect, test, type Page } from '@playwright/test'
import { busyGame, go, loadSave, open } from './helpers'

const rows = (page: Page) => page.locator('[data-row]').allTextContents()

async function openMerge(page: Page) {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: '2048 No. 1' })).toBeVisible()
}

test('arrow keys slide the tiles, and a reload keeps them', async ({ page }) => {
  await openMerge(page)
  const before = await rows(page)
  for (const key of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'a', 's'])
    await page.keyboard.press(key)
  await expect.poll(() => rows(page)).not.toEqual(before)
  // The bots also trigger saves, so wait for the moves to settle first.
  await page.waitForTimeout(300)
  const after = await rows(page)
  await page.reload()
  await go(page, '2048')
  expect(await rows(page)).toEqual(after)
})

test('a new board asks before discarding this one, and grows with the grid', async ({ page }) => {
  await openMerge(page)
  await expect(page.locator('[data-row]')).toHaveCount(4)
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(page.getByRole('heading', { name: '2048 No. 1' })).toBeVisible()
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(page.getByRole('heading', { name: '2048 No. 2' })).toBeVisible()
  await expect(page.locator('[data-row]')).toHaveCount(5)
})
