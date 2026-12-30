import { expect, type Page } from '@playwright/test'
import { busyGame, calm, go, loadSave, open, pass, stock, test } from './helpers'

const rate = async (page: Page, name: Parameters<typeof stock>[1]) => {
  await calm(page)
  const text = await stock(page, name).locator('xpath=following-sibling::small').textContent()
  return Number(text!.replace('−', '-').replace('/s', ''))
}

async function openPowered(page: Page, owned: Record<string, number>, charge = 1e5) {
  await open(page)
  const stock = { ore: 1e6, alloy: 0, hours: 0, charge }
  await loadSave(page, busyGame({ stock, owned }))
  await go(page, 'Hanoi')
}

test('agents that are plugged in work faster for charge', async ({ page }) => {
  await openPowered(page, { plug: 1 })
  const bots = page.getByRole('switch', { name: /^Plug in these agents/ })
  const [hours, charge] = [await rate(page, 'hours'), await rate(page, 'charge')]
  await bots.click()
  await expect(bots).toBeChecked()
  expect((await rate(page, 'hours')) / hours).toBeCloseTo(1.5, 1)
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
  await page.getByRole('switch', { name: /^Plug in these agents/ }).click()
  expect((await rate(page, 'hours')) / hours).toBeCloseTo(1.5, 1)
})

const surge = (page: Page) => page.getByRole('group', { name: /^Turbo ×3/ })
const choice = (page: Page, length: string) =>
  surge(page).getByRole('button', { name: new RegExp(`^${length} [\\d.,]+[KM]? charge$`) })

test('a surge makes one game pay three times as much for a while', async ({ page }) => {
  await openPowered(page, { plug: 1, surge: 1 })
  const hours = await rate(page, 'hours')
  await expect(surge(page)).toContainText('for charge')
  await choice(page, '1 min').click()
  await expect(surge(page)).toContainText('1m left')
  // The first one also brings a sticker, which pays a little.
  expect((await rate(page, 'hours')) / hours).toBeCloseTo(3, 0)
  await pass(page, 5)
  await expect(surge(page)).toContainText('55s left')
  // The key adds a little more.
  await page.keyboard.press('c')
  await expect(surge(page)).toContainText('1m 5s left')
  // It belongs to this game alone, and the tab shows it from anywhere.
  await go(page, '2048')
  await expect(surge(page)).toContainText('for charge')
  await page.keyboard.press('c')
  await expect(surge(page)).toContainText('10s left')
  await go(page, 'Hanoi')
  await expect(surge(page)).toContainText('1m 5s left')
  await pass(page, 65)
  await expect(surge(page)).toContainText('for charge')
  expect((await rate(page, 'hours')) / hours).toBeLessThan(1.5)
})

test('whoever has little charge can still afford a short surge', async ({ page }) => {
  await openPowered(page, { plug: 1, surge: 1 })
  const price = async (length: string) =>
    Number(
      (await choice(page, length).textContent())!.match(/([\d,]+) charge/)![1]!.replace(',', ''),
    )
  const short = await price('10 s')
  expect(await price('1 min')).toBeGreaterThan(5 * short)
  await openPowered(page, { plug: 1, surge: 1 }, 1.5 * short)
  await expect(choice(page, '10 s')).toHaveAttribute('aria-disabled', 'false')
  await expect(choice(page, '1 min')).toHaveAttribute('aria-disabled', 'true')
  await choice(page, '1 min').click({ force: true })
  await calm(page)
  await expect(surge(page)).toContainText('for charge')
  await choice(page, '10 s').click()
  await expect(surge(page)).toContainText('10s left')
  await expect(choice(page, '10 s')).toHaveAttribute('aria-disabled', 'true')
})
