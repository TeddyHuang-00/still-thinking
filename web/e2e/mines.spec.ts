import { expect, test } from '@playwright/test'
import { almostSolved, board, busyGame, cell, loadSave, open } from './helpers'

test('a reload restores the exact board', async ({ page }) => {
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await page.locator('[aria-label$="covered"]').first().click({ button: 'right' })
  await expect(page.getByText('9 mines left to flag')).toBeVisible()

  const before = await board(page)
  await page.reload()
  await expect(page.locator('[data-cell]')).toHaveCount(64)
  expect(await board(page)).toEqual(before)
})

test('can be played with only a keyboard', async ({ page }) => {
  await open(page)
  // Tab until the board is reached, as a player would.
  for (let presses = 0; presses < 12; presses++) {
    if (await cell(page, 0).evaluate((element) => element === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(cell(page, 0)).toBeFocused()

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(cell(page, 9)).toBeFocused()
  await page.keyboard.press('f')
  await expect(cell(page, 9)).toHaveAccessibleName('Row 2, column 2, flagged')
  await page.keyboard.press('f')
  await page.keyboard.press('Enter')
  await expect(cell(page, 9)).toHaveAccessibleName('Row 2, column 2, clear')

  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowLeft')
  await expect(cell(page, 8)).toBeFocused()

  await page.keyboard.press('n')
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused()
  await page.getByRole('button', { name: 'Discard it' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Minesweeper No. 2' })).toBeVisible()
})

test('solving a board stamps and counts it', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(page.getByText('3 solved')).toBeVisible()
  await cell(page, 63).click()
  await expect(page.getByText('Solved', { exact: true })).toBeVisible()
  await expect(page.getByText('4 solved')).toBeVisible()
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
})

test('digging a mine shows where the others were', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click({ button: 'right' })
  await cell(page, 0).click()
  await expect(page.getByText('That was a mine.')).toBeVisible()
  await expect(cell(page, 0)).toHaveAccessibleName(/the mine you dug/)
  await expect(cell(page, 2)).toHaveAccessibleName(/, mine/)
  await expect(cell(page, 63)).toHaveAccessibleName(/flagged by mistake/)
  // Nothing is lost by starting again now, so it doesn't ask.
  await page.getByRole('button', { name: 'New board' }).click()
  await expect(page.getByRole('heading', { name: 'Minesweeper No. 6' })).toBeVisible()
})

test('keeping an unfinished board also keeps its size', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('group', { name: 'Board size' }), 'not for beginners').toBeHidden()
  await loadSave(page, busyGame())
  const size = page.getByRole('group', { name: 'Board size' })
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Next board/ }).click()
  await expect(page.getByRole('heading', { name: 'Minesweeper No. 3' })).toBeVisible()
  await size.getByText('Large').click()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(size.getByRole('radio', { name: 'Medium' })).toBeChecked()
  await expect(page.locator('[data-cell]')).toHaveCount(130)
})
