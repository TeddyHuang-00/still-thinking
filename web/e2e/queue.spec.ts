import { expect } from '@playwright/test'
import { busyGame, go, loadSave, open, stock, test, upgrade } from './helpers'

const HOUR = 3_600_000
const nothing = { ore: 0, alloy: 0, hours: 0, charge: 0 }

test('what is too dear waits on the list until there is enough', async ({ page }) => {
  await open(page)
  const hours = 1383 // The next level of the calendar costs 1,400.
  await loadSave(page, busyGame({ stock: { ...nothing, hours }, owned: { queue: 1 } }))
  await go(page, 'Hanoi')
  const list = page.getByRole('region', { name: 'Shopping list' })
  await expect(list.getByRole('listitem')).toHaveCount(2)

  const [soon, later] = [upgrade(page, 'calendar'), upgrade(page, 'queue')]
  await expect(soon).toContainText('×1.2 → ×1.3')
  await soon.click()
  await later.click()
  await expect(later).toContainText('Listed')
  // The list is full.
  await expect(upgrade(page, 'towerCrew')).toHaveAttribute('aria-disabled', 'true')

  await expect(soon).toContainText('×1.3 → ×1.4', { timeout: 15_000 })
  // Numbers wait for their next level.
  await expect(soon).toContainText('Keeps buying')
  await list.getByRole('button', { name: /Shopping list, Hanoi/ }).click()
  await expect(list.getByRole('button')).toHaveCount(1)
  await expect(later).not.toContainText('Listed')
})

test('the list goes on while the game is closed', async ({ page }) => {
  await open(page)
  const save = JSON.parse(atob(busyGame({ stock: nothing, owned: { queue: 1, minesYield: 1 } })))
  save.game.queue = ['minesYield']
  save.game.clock = Date.now() - HOUR
  await loadSave(page, btoa(JSON.stringify(save)))
  const away = page.getByRole('dialog', { name: 'While you were away' })
  await expect(away.getByRole('listitem')).toHaveText([/Richer ground/])
  await away.getByRole('button', { name: 'Carry on' }).click()
  await expect(upgrade(page, 'minesYield')).toContainText('Keeps buying')
})

test('without a list, only what is affordable can be tapped', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: nothing, owned: { queue: 0 } }))
  await expect(stock(page, 'ore')).toBeVisible()
  await expect(upgrade(page, 'minesCrew')).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByRole('region', { name: 'Shopping list' })).toHaveCount(0)
})
