import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import {
  board,
  calm,
  cell,
  lateGames,
  loadSave,
  open,
  openMenu,
  pack,
  reload,
  sample,
  test,
} from './helpers'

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

const key = (page: Page, id: string) => page.locator(`[data-binding="${id}"]`)
const button = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true })

test('Vim is opt-in in Editor and the same layout works after changing theme', async ({ page }) => {
  await open(page, '/?theme=editor', { save: lateGames({}) })
  await cell(page, 0).focus()
  await page.keyboard.press('l')
  await expect(cell(page, 0)).toBeFocused()
  await openMenu(page, 'Look')
  await expect(button(page, 'Vim')).toHaveCount(0)
  await button(page, 'Keys').click()
  await expect(button(page, 'Default')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Vim').click()
  await expect(button(page, 'Vim')).toHaveAttribute('aria-pressed', 'true')
  await expect(key(page, 'mergeHammer')).toHaveText('B')
  await expect(key(page, 'lifeMemory')).toHaveText('R')
  await button(page, 'Look').click()
  await page.getByRole('radio', { name: 'Printout' }).check({ force: true })
  await button(page, 'Close').click()
  await cell(page, 0).focus()
  for (const [press, at] of [
    ['l', 1],
    ['j', 9],
    ['h', 8],
    ['k', 0],
    ['ArrowRight', 1],
  ] as const) {
    await page.keyboard.press(press)
    await expect(cell(page, at)).toBeFocused()
  }
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog')).toContainText('HJKL')
  await page.keyboard.press('Escape')
  await reload(page)
  await openMenu(page, 'Keys')
  await expect(button(page, 'Vim')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Default').click()
  await expect(key(page, 'mergeHammer')).toHaveText('H')
  await expect(key(page, 'lifeMemory')).toHaveText('L')
  await button(page, 'Undo change').click()
  await expect(button(page, 'Vim')).toHaveAttribute('aria-pressed', 'true')
})

test('a reserved key or a conflict can be cancelled without closing the menu or playing', async ({
  page,
}) => {
  await open(page)
  const before = await board(page)
  await openMenu(page, 'Keys')
  const flag = key(page, 'mines.flag')
  await flag.press('Enter')
  await page.keyboard.press('/')
  await expect(page.getByText(/Use a letter/)).toBeVisible()
  await page.keyboard.press('n')
  await expect(page.getByText(/Key already in use.*new board/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(flag).toBeFocused()
  await expect(flag).toHaveText('F')
  await flag.click()
  await page.keyboard.press('n')
  await button(page, 'Swap keys').click()
  await expect(flag).toHaveText('N')
  await expect(key(page, 'mines.new')).toHaveText('F')
  await flag.click()
  await button(page, 'Clear key').click()
  await expect(flag).toHaveAccessibleName(/Unbound/)
  await button(page, 'Undo change').click()
  await expect(flag).toHaveText('N')
  await page.keyboard.press('Escape')
  expect(await board(page)).toEqual(before)
  await cell(page, 0).press('n')
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
})

test('rapid edits including a Cyrillic key travel with a backup', async ({
  page,
  stranger,
}, info) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'showSaveFilePicker'))
  await open(page)
  await openMenu(page, 'Keys')
  await button(page, 'Vim').click()
  const flag = key(page, 'mines.flag')
  await flag.click()
  await flag.dispatchEvent('keydown', { code: 'KeyV', key: 'м', bubbles: true })
  await key(page, 'help').click()
  await page.keyboard.press('i')
  await expect(flag).toHaveText('V')
  await expect(key(page, 'help')).toHaveText('I')
  await expect(key(page, 'alt.right')).toHaveText('L')
  await button(page, 'Save').click()
  const file = page.waitForEvent('download')
  await button(page, 'Download a copy').click()
  const saved = info.outputPath('key-layout.txt')
  await (await file).saveAs(saved)
  await open(stranger)
  await loadSave(stranger, readFileSync(saved, 'utf8'))
  await cell(stranger, 0).focus()
  await stranger.keyboard.press('l')
  await expect(cell(stranger, 1)).toBeFocused()
  await stranger.keyboard.press('v')
  await expect(cell(stranger, 1)).toHaveAccessibleName(/flagged/)
  await stranger.keyboard.press('i')
  await expect(stranger.getByRole('dialog', { name: 'Minesweeper' })).toContainText('HJKL')
})
