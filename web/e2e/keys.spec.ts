import { expect } from '@playwright/test'
import { board, calm, cell, open, pack, sample, test } from './helpers'

test('a saved layout steers the board and the lesson, without double firing', async ({ page }) => {
  const save = sample('-new')
  save.game.controls.bindings = [
    ['alt.right', 'l'],
    ['alt.down', 'j'],
    ['lifeMemory', 'r'],
    ['mines.flag', 'v'],
    ['mines.new', 'p'],
    ['mines.play', 'e'],
    ['help', 'i'],
  ]
  await open(page, '/', { save: pack(save) })
  await cell(page, 0).focus()
  await page.keyboard.press('l')
  await page.keyboard.press('j')
  const here = cell(page, 9)
  await expect(here).toBeFocused()
  await page.keyboard.press('f')
  await calm(page)
  await expect(here).toHaveAccessibleName(/covered/)
  await page.keyboard.press('v')
  await expect(here).toHaveAccessibleName(/flagged/)
  await page.keyboard.press('v')
  await page.keyboard.press('e')
  await expect(here).toHaveAccessibleName(/clear/)
  const before = await board(page)
  await here.dispatchEvent('keydown', { key: 'p', repeat: true })
  await page.keyboard.press('n')
  await page.keyboard.press('i')
  const guide = page.getByRole('dialog', { name: 'Minesweeper' })
  for (const key of ['V', 'E', 'P'])
    await expect(guide.getByText(key, { exact: true })).toBeVisible()
  await page.keyboard.press('p')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Keep playing' })).toHaveCount(0)
  expect(await board(page)).toEqual(before)
  await page.keyboard.press('p')
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused()
})
