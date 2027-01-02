import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  cell,
  go,
  lateGames,
  open,
  pass,
  plainTower,
  reload,
  test,
} from './helpers'

const manual = (page: Page) => page.getByRole('switch', { name: /^No help/ })
const copilot = (page: Page) => page.getByRole('switch', { name: 'Copilot' })
const hint = (page: Page) => page.locator('[data-peg] .hint')

const hide = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, 'hidden', { get: () => hidden, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

test('No help is local to the board and leaving it restores the chosen helpers', async ({
  page,
}) => {
  await open(page, '/', { save: busyGame({ helping: true, owned: plainTower }) })
  await copilot(page).press('Tab')
  await expect(manual(page)).toBeFocused()
  await expect(manual(page)).toContainText(
    'Only while you’re viewing this board. Switch games or leave the tab and your active helpers take over. Offline progress continues as usual.',
  )
  await manual(page).click()
  await expect(copilot(page)).toHaveCount(0)
  await expect(manual(page)).toBeChecked()
  await go(page, 'Hanoi')
  await expect(manual(page)).not.toBeChecked()
  await expect(copilot(page)).toBeChecked()
  await manual(page).click()
  await expect(manual(page)).toBeChecked()
  await expect(hint(page)).toHaveCount(0)
  await pass(page, 60)
  await expect(page.getByText('Moves 0 · Target 7')).toBeVisible()
  await go(page, 'Minesweeper')
  await expect(manual(page)).toBeChecked()
  await pass(page, 60)
  await go(page, 'Hanoi')
  await expect(page.getByText('Perfect: done in 7 moves')).toBeVisible()
  await page.getByRole('button', { name: 'New tower' }).click()
  await pass(page, 60)
  await expect(page.getByText('Moves 0 · Target 7')).toBeVisible()
  await hide(page, true)
  await pass(page, 90)
  await hide(page, false)
  await expect(page.getByText('Perfect: done in 7 moves')).toBeVisible()
  await expect(manual(page)).toBeChecked()
  await manual(page).click()
  await expect(copilot(page)).toBeChecked()
  await copilot(page).click()
  await manual(page).click()
  await expect(manual(page)).toBeChecked()
  await reload(page)
  await expect(manual(page)).toBeChecked()
  await manual(page).click()
  await expect(copilot(page)).not.toBeChecked()
})

test('No help confirms a restart and keeps the fourth peg but moves one disk at a time', async ({
  page,
}) => {
  await open(page, '/', {
    save: busyGame({ owned: { towerLoose: 1, towerGrip: 1, towerDisks: 2 } }),
  })
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'New tower' }).click()
  await expect(hint(page)).toHaveCount(2)
  await page.locator('[data-peg]', { hasText: '↑' }).click()
  await page.locator('[data-peg]', { hasText: '↓' }).click()
  await expect(page.getByText(/^Moves 1 ·/)).toBeVisible()
  await manual(page).click()
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(manual(page)).not.toBeChecked()
  await expect(page.getByText(/^Moves 1 ·/)).toBeVisible()
  await manual(page).click()
  await page.getByRole('button', { name: 'Start fresh' }).click()
  await expect(manual(page)).toBeChecked()
  await expect(hint(page)).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0)
  await expect(page.getByText('1 force push')).toHaveCount(0)
  const pegs = page.locator('[data-peg]')
  await expect(pegs).toHaveCount(4)
  await page.locator('[data-peg][aria-label*="bottom"]').click()
  const empty = await pegs.evaluateAll((all) =>
    all.findIndex((p) => p.getAttribute('aria-label')!.includes('empty')),
  )
  await pegs.nth(empty).click()
  await expect(pegs.nth(empty)).toHaveAccessibleName(/disks 1 from the bottom/)
  await page.keyboard.press('u')
  await calm(page)
  await expect(page.getByText(/^Moves 1 ·/)).toBeVisible()
})

test('No help removes Reversi previews but legal moves and the opponent still work', async ({
  page,
}) => {
  const discs = ['......', '......', '..ox..', '..xo..', '......', '......'].join('')
  const board = { discs, width: 6, turn: 'you', latest: null, passed: false }
  await open(page, '/', { save: lateGames({ reversi: { board } }) })
  await go(page, 'Reversi')
  await page.getByRole('switch', { name: /^Version \d+ plays/ }).press('Tab')
  await expect(manual(page)).toBeFocused()
  await pass(page, 1)
  await expect(page.locator('[data-cell].hinted')).toHaveCount(1)
  await manual(page).click()
  await expect(manual(page)).toBeChecked()
  await expect(page.locator('[data-cell].free,[data-cell].hinted')).toHaveCount(0)
  await cell(page, 13).hover()
  await expect(page.locator('.turning')).toHaveCount(0)
  await cell(page, 13).click()
  await expect(cell(page, 13)).toHaveAccessibleName(/your disc/)
  await pass(page, 5)
  await expect(page.locator('[data-cell] .disc')).toHaveCount(6)
  await expect(page.getByRole('status').first()).toHaveText('Your move')
  await manual(page).click()
  await pass(page, 1)
  await expect(page.locator('[data-cell].hinted')).toHaveCount(1)
})
