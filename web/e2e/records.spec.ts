import { expect } from '@playwright/test'
import { almostSolved, busyGame, cell, go, loadSave, open, openMenu, test } from './helpers'

test('a new sticker is announced, and kept in the album', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await page.getByRole('button', { name: /New sticker/ }).click()

  const records = page.getByRole('dialog', { name: 'Log' })
  const stamp = records.locator('[data-feat="helloWorld"]')
  await expect(stamp).toHaveClass(/has/)
  await stamp.click()
  await expect(records.getByRole('status')).toContainText('Hello, world!')
  await expect(records.locator('[data-feat="konami"]')).toContainText('???')
})

test('nothing is given away before its time', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  const log = page.getByRole('dialog', { name: 'Log' })
  await expect(log.getByRole('heading', { level: 3 })).toHaveText([/Cold start/, /Secret/])
  // This one is about a game that the player hasn't met.
  const conflict = log.locator('[data-feat="mergeConflict"]')
  await expect(conflict).toHaveText(/^\s*\?\s*\?\?\?\s*$/)
  await conflict.click()
  await expect(log.getByRole('status')).not.toContainText('2048')

  await log.getByRole('button', { name: 'Statistics' }).click()
  await expect(log.getByText('Sand')).toBeVisible()
  for (const later of ['Silicon', 'Chips', 'Tokens', '2048', 'version', 'generation']) {
    await expect(log.getByText(later), later).toHaveCount(0)
  }
})

test('statistics follow the game', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'Log', exact: true }).click()
  await page.getByRole('button', { name: 'Statistics' }).click()
  const opened = page.getByText('Game open').locator('..')
  await expect(opened).toContainText(/[1-9]\d*s/)
  await page.getByText('This version').click()
  await expect(page.getByRole('radio', { name: 'This version' })).toBeChecked()
  await expect(opened).toContainText(/[1-9]\d*s/)
})

test('everything can be read in Chinese, and stays that way', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Hanoi')
  await openMenu(page)
  await page.getByText('简体中文').click()
  // In the same place as before
  await expect(page.getByRole('dialog', { name: '菜单' })).toBeVisible()
  await page.getByRole('button', { name: '关闭', exact: true }).click()
  await expect(page.getByRole('heading', { name: '汉诺塔' })).toBeVisible()
  await expect(page).toHaveTitle('思考中 - 放置解谜游戏')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.getByRole('button', { name: '菜单' })).toBeVisible()
})

test.describe('a visitor from China', () => {
  test.use({ locale: 'zh-CN' })

  test('is greeted in Chinese', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('dialog', { name: '扫雷' })).toBeVisible()
  })
})

test('every key can be looked up again', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.keyboard.press(']')
  await expect(page.getByRole('heading', { name: 'Refinery #' })).toBeVisible()
  await page.keyboard.press('?')
  const rules = page.getByRole('dialog', { name: '2048' })
  const tools = rules.getByRole('list').last()
  await expect(tools.getByText('Undo.')).toBeVisible()
  await expect(tools.getByText('Wildcards.')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.keyboard.press('[')
  await expect(page.getByRole('heading', { name: 'Quarry #' })).toBeVisible()

  await openMenu(page)
  const keys = page.getByRole('dialog', { name: 'Menu' })
  await expect(keys.getByText('Undo').first()).toBeVisible()
})
