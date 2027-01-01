import { expect, type Page } from '@playwright/test'
import { busyGame, calm, go, loadSave, open, pack, reload, test, unpack } from './helpers'

const rows = (page: Page) => page.locator('[data-row]').allTextContents()

async function openMerge(page: Page, save = busyGame()) {
  await open(page)
  await loadSave(page, save)
  await go(page, '2048')
  await expect(page.getByRole('heading', { name: 'Refinery #1' })).toBeVisible()
}

const STAR = 31

/** A game with these powers of two on the board. Tiles start as 2s. */
function laidOut(rows: number[][]) {
  const save = unpack(busyGame({ owned: { mergeWild: 1, mergeSeeds: 1 } }))
  const cells = rows.flat()
  const tiles = cells.map((power, cell) => ({ id: cell, cell, power }))
  Object.assign(save.game.merge, {
    side: rows.length,
    tiles: tiles.filter(({ power }) => power > 0),
    next_id: cells.length,
    past: [],
  })
  return pack(save)
}

test('the hammer cannot take the last tile or stay armed across boards', async ({ page }) => {
  await openMerge(
    page,
    laidOut([
      [1, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]),
  )
  const hammer = page.getByRole('button', { name: /^Hammer \(/ })
  await hammer.click()
  await page.locator('[data-smash]').first().click()
  await expect(hammer).toBeDisabled()
  await page.keyboard.press('h')
  await expect(page.locator('[data-smash]')).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(hammer).toBeEnabled()
  await hammer.click()
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(page.getByRole('heading', { name: 'Refinery #2' })).toBeVisible()
  await expect(hammer).toHaveAttribute('aria-pressed', 'false')
})

test('Undo shows the silicon to repay and the cards use the current win threshold', async ({
  page,
}) => {
  await openMerge(
    page,
    laidOut([
      [1, 1, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ]),
  )
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.getByRole('dialog')).toContainText('from 512')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.keyboard.press('ArrowLeft')
  await page.getByRole('button', { name: /^Undo \(/ }).click()
  const balance = page.getByRole('button', { name: /silicon to repay/ })
  await balance.click()
  await expect(page.getByText(/You kept the silicon/)).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(balance).toBeHidden()
})

test('a stuck board that a hammer can save still asks before discarding', async ({ page }) => {
  await openMerge(
    page,
    laidOut([
      [1, 2, 1, 2],
      [2, 1, 2, 1],
      [1, 2, 1, 2],
      [2, 1, 2, 1],
    ]),
  )
  await expect(page.getByText('No more slides.')).toBeVisible()
  await expect(page.locator('[aria-label="Slide left"]')).toBeDisabled()
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await page.keyboard.press('h')
  await page.locator('[data-smash]').first().click()
  await expect(page.locator('[aria-label="Slide left"]')).toBeEnabled()
})

test('arrow keys slide the tiles, and a reload keeps them', async ({ page }) => {
  await openMerge(page)
  const before = await rows(page)
  for (const key of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'a', 's'])
    await page.keyboard.press(key)
  await calm(page)
  const after = await rows(page)
  expect(after).not.toEqual(before)
  await reload(page)
  await go(page, '2048')
  await expect.poll(() => rows(page)).toEqual(after)
})

test('a new board asks before discarding this one, and grows with the grid', async ({ page }) => {
  await openMerge(page)
  await expect(page.locator('[data-row]')).toHaveCount(4)
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await calm(page)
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
  await expect(targets.first()).toBeVisible()
  const tiles = await targets.count()
  await targets.first().click()
  await expect(targets).toHaveCount(0)
  await expect(page.locator('.tile'), 'a smashed tile crumbles away').toHaveCount(tiles - 1)
  await page.getByRole('button', { name: 'Hammer (1)' }).click()
  await expect(targets).toHaveCount(tiles - 1)
  await page.keyboard.press('Escape')
  await expect(targets).toHaveCount(0)
})

test('stars merge up to the number that is noted, whether they move or wait', async ({ page }) => {
  const rows = [
    [STAR, 3, 0, 0],
    [3, STAR, 0, 0],
    [STAR, 7, STAR, 8],
    [8, STAR, 0, 0],
  ]
  await openMerge(page, laidOut(rows))
  await page.keyboard.press('ArrowLeft')
  await calm(page)
  const row = (at: number) => page.locator(`[data-row="${at}"]`)
  await expect(row(0)).toHaveText(/^Row 1: 32,/)
  await expect(row(1)).toHaveText(/^Row 2: 32,/)
  await expect(row(2)).toHaveText(/^Row 3: 512, star, 512,/)
  await expect(row(3)).toHaveText(/^Row 4: 512, star,/)
  await expect(page.locator('.tile:not(.gone) .grown'), 'every merge shows').toHaveCount(3)

  await page.getByRole('button', { name: 'Stars up to 256' }).click()
  await expect(page.getByText('they can’t stand each other')).toBeVisible()
})
