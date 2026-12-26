import { expect, type Page } from '@playwright/test'
import { busyGame, go, loadSave, open, stock, test } from './helpers'

const rate = async (page: Page, name: Parameters<typeof stock>[1]) => {
  const text = await stock(page, name).locator('xpath=following-sibling::small').textContent()
  return Number(text!.replace('−', '-').replace('/s', ''))
}

async function openPowered(page: Page, owned: Record<string, number>, charge = 1e5) {
  await open(page)
  const stock = { ore: 1e6, alloy: 0, hours: 0, charge }
  await loadSave(page, busyGame({ stock, owned }))
  await go(page, 'Hanoi')
}

test('bots that are plugged in work faster for charge', async ({ page }) => {
  await openPowered(page, { plug: 1 })
  const bots = page.getByRole('switch', { name: /^Plug in these bots/ })
  const [hours, charge] = [await rate(page, 'hours'), await rate(page, 'charge')]
  await bots.click()
  await expect(bots).toBeChecked()
  await expect.poll(async () => (await rate(page, 'hours')) / hours).toBeCloseTo(1.5, 1)
  expect(await rate(page, 'charge')).toBeLessThan(charge)

  // With one socket, the plug goes from one thing to the next.
  const boards = page.getByRole('switch', { name: /^Plug in my boards/ })
  await boards.click()
  await expect(boards).toBeChecked()
  await expect(bots).not.toBeChecked()
  await go(page, 'Snake')
  await expect(page.getByRole('switch', { name: /^Plug in/ })).toHaveCount(0)
})

test('a plug works at full power however little charge there is', async ({ page }) => {
  await openPowered(page, { plug: 1 }, 0)
  const hours = await rate(page, 'hours')
  await page.getByRole('switch', { name: /^Plug in these bots/ }).click()
  await expect.poll(async () => (await rate(page, 'hours')) / hours).toBeCloseTo(1.5, 1)
})

test('a surge pays three times as much for a while', async ({ page }) => {
  await openPowered(page, { plug: 1, surge: 1 })
  const hours = await rate(page, 'hours')
  const surge = page.getByRole('button', { name: /^Surge ×3/ })
  await expect(surge).toHaveAccessibleName(/charge$/)
  await page.keyboard.press('c')
  await expect(surge).toHaveAccessibleName(/\d+ s$/)
  await expect.poll(async () => (await rate(page, 'hours')) / hours).toBeCloseTo(3, 1)
  await expect(surge).toHaveAccessibleName(/5\d s$/)
  // It goes on wherever the player goes.
  await go(page, '2048')
  await expect(surge).toHaveAccessibleName(/5\d s$/)
})

test('a surge has to be paid for', async ({ page }) => {
  await openPowered(page, { plug: 1, surge: 1 }, 10)
  const surge = page.getByRole('button', { name: /^Surge ×3/ })
  await expect(surge).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('c')
  await page.waitForTimeout(300)
  await expect(surge).toHaveAccessibleName(/charge$/)
})
