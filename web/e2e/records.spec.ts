import { expect } from '@playwright/test'
import { almostSolved, busyGame, cell, go, loadSave, open, openMenu, test } from './helpers'

test('a new stamp is announced, and kept in the album', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  await page.getByRole('button', { name: /New stamp/ }).click()

  const records = page.getByRole('dialog', { name: 'Records' })
  const stamp = records.locator('[data-feat="helloWorld"]')
  await expect(stamp).toHaveClass(/has/)
  await stamp.click()
  await expect(records.getByRole('status')).toContainText('Hello, world!')
  await expect(records.locator('[data-feat="konami"]')).toContainText('???')
})

test('statistics follow the game', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'Records' }).click()
  await page.getByRole('button', { name: 'Figures' }).click()
  const opened = page.getByText('Game open').locator('..')
  await expect(opened).toContainText(/[1-9]\d*s/)
  await page.getByText('This edition').click()
  await expect(page.getByRole('radio', { name: 'This edition' })).toBeChecked()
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
  await page.getByRole('button', { name: '关闭' }).click()
  await expect(page.getByRole('heading', { name: '汉诺塔' })).toBeVisible()
  await expect(page).toHaveTitle('思考中')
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
  await expect(page.getByRole('heading', { name: '2048 No.' })).toBeVisible()
  await page.keyboard.press('?')
  const rules = page.getByRole('dialog', { name: '2048' })
  const tools = rules.getByRole('list').last()
  await expect(tools.getByText('Undo.')).toBeVisible()
  await expect(tools.getByText('Wild tiles.')).toBeHidden()
  await page.keyboard.press('Escape')
  await page.keyboard.press('[')
  await expect(page.getByRole('heading', { name: 'Minesweeper No.' })).toBeVisible()

  await openMenu(page)
  const keys = page.getByRole('dialog', { name: 'Menu' })
  await expect(keys.getByText('Undo').first()).toBeVisible()
})
