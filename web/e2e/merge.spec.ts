import { expect, type Page } from '@playwright/test'
import { busyGame, go, loadSave, open, test } from './helpers'

const rows = (page: Page) => page.locator('[data-row]').allTextContents()

async function openMerge(page: Page) {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: 'Refinery #1' })).toBeVisible()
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
  await expect(page.getByRole('heading', { name: 'Refinery #1' })).toBeVisible()
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(page.getByRole('heading', { name: 'Refinery #2' })).toBeVisible()
  await expect(page.locator('[data-row]')).toHaveCount(5)
})

test('slides can be taken back and tiles smashed, but only so often', async ({ page }) => {
  await openMerge(page)
  await expect(page.locator('[data-row]').first()).toBeAttached()
  const before = await rows(page)
  await page.keyboard.press('ArrowLeft')
  await expect.poll(() => rows(page)).not.toEqual(before)
  await page.getByRole('button', { name: 'Undo (3)' }).click()
  await expect.poll(() => rows(page)).toEqual(before)
  await expect(page.getByRole('button', { name: 'Undo (2)' })).toBeVisible()

  await page.getByRole('button', { name: 'Hammer (2)' }).click()
  await expect(page.getByText('Pick a tile to smash.')).toBeVisible()
  const targets = page.locator('[data-smash]')
  const tiles = await targets.count()
  await targets.first().click()
  await expect(targets).toHaveCount(0)
  await expect(page.locator('.tile'), 'a smashed tile crumbles away').toHaveCount(tiles - 1)
  await page.getByRole('button', { name: 'Hammer (1)' }).click()
  await expect(targets).toHaveCount(tiles - 1)
  await page.keyboard.press('Escape')
  await expect(targets).toHaveCount(0)
})
