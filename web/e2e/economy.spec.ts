import { expect } from '@playwright/test'
import { almostSolved, busyGame, cell, go, loadSave, open, stock, test, upgrade } from './helpers'

test('a solved board leads to a first upgrade', async ({ page }) => {
  await open(page)
  await expect(page.getByRole('heading', { name: 'Upgrades' })).toBeHidden()
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  // The first win pays at once. Chains and hauls come much later.
  await expect(stock(page, 'ore')).toHaveText('216')
  await expect(page.getByRole('button', { name: /^Bank/ })).toBeHidden()

  // Too dear, so nothing happens. Playwright has to be forced to try.
  await expect(upgrade(page, 'minesChord')).toHaveAttribute('aria-disabled', 'true')
  await upgrade(page, 'minesChord').click({ force: true })
  await expect(stock(page, 'ore')).toHaveText('216')

  await upgrade(page, 'minesYield').click()
  await expect(upgrade(page, 'minesYield')).toContainText('×1.5 → ×2 sand')
  await expect(page.getByText('Pay ×1.5')).toBeVisible()
})

test('a chain of wins can be banked', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: { ore: 0, alloy: 0, hours: 0, charge: 0 } }))
  await expect(page.getByRole('button', { name: 'Next board pays ×1.5' })).toBeVisible()
  await page.getByRole('button', { name: 'Bank 5,531 sand' }).click()
  await expect(stock(page, 'ore')).toHaveText(/^5,\d+$/)
  await expect(page.getByRole('button', { name: /^Bank/ })).toBeHidden()
})

test('agents play real boards and earn while you watch', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: { ore: 0, alloy: 0, hours: 0, charge: 0 } }))
  await expect(page.getByRole('heading', { name: 'Your 2 agents' })).toBeVisible()
  await expect(upgrade(page, 'minesYield')).toContainText(/in \d+/)
  const bot = page.locator('canvas').first()
  const picture = () => bot.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const before = await picture()
  await expect.poll(picture).not.toBe(before)
  // Merges pay at once, but Minesweeper only when a board ends.
  await expect(stock(page, 'alloy')).not.toHaveText('0', { timeout: 15_000 })
})

test('time away is worked and reported', async ({ page }) => {
  await open(page)
  const hours = 3600 * 1000
  await loadSave(page, busyGame({ clock: Date.now() - 30 * hours }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report).toContainText('You were gone for 1d 6h. Your agents worked for 12h of it.')
  await expect(report).toContainText('Silicon')
  await report.getByRole('button', { name: 'Carry on' }).click()
  await expect(report).toBeHidden()
})

test('a short absence is not reported', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ clock: Date.now() - 60 * 1000 }))
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('a new version asks first, starts afresh and pays for a skill', async ({ page }) => {
  await open(page)
  const editions = { number: 1, acclaim: 0, lifetime: 1.5e9, can_forget: false }
  await loadSave(page, busyGame({ editions }))
  await go(page, 'Training')
  await page.getByRole('button', { name: 'Train a new version' }).click()
  await expect(page.getByText('Start afresh for 3 parameters?')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Not yet' })).toBeFocused()
  await page.getByRole('button', { name: 'Train a new version' }).click()

  await expect(page.getByRole('heading', { name: 'Version 2' })).toBeVisible()
  await expect(page.getByText('Everything pays ×1.15')).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('button')).toHaveText([
    'Minesweeper',
    'Training',
  ])
  await page.getByRole('button', { name: /^Warm cache/ }).click()
  await expect(page.getByRole('button', { name: /^Warm cache/ })).toContainText('Learnt')
  await expect(page.getByText('0 to spend')).toBeVisible()
})

test('nothing is left to spend once every skill is learnt', async ({ page }) => {
  await open(page)
  const editions = { number: 5, acclaim: 1e6, lifetime: 1e26, can_forget: true }
  await loadSave(page, busyGame({ editions }))
  await go(page, 'Training')
  const talents = page.locator('[data-talent]')
  await talents.first().click()
  await expect(page.getByRole('button', { name: 'Unlearn everything' })).toBeVisible()
  for (const talent of (await talents.all()).slice(1)) {
    await talent.click()
    await expect(talent).toContainText('Learnt')
  }
  await expect(page.getByText('All learnt')).toBeVisible()
  await expect(page.getByText('to spend')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Unlearn everything' })).toBeHidden()
})
