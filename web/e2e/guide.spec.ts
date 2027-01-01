import { expect } from '@playwright/test'
import {
  almostSolved,
  board,
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  open,
  openMenu,
  pack,
  pass,
  reload,
  still,
  stock,
  test,
  unpack,
  upgrade,
} from './helpers'

test('picture cards explain each game once, and again when asked', async ({ page }) => {
  await page.goto('/')
  const cards = page.getByRole('dialog', { name: 'Minesweeper' })
  await expect(cards.getByRole('listitem')).toHaveCount(3)
  await cards.getByRole('button', { name: 'Let’s play' }).click()
  await expect(cards).toBeHidden()
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)

  await reload(page)
  await expect(cards).toBeHidden()
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(cards).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(cards).toBeHidden()

  await loadSave(page, busyGame())
  await go(page, 'Hanoi')
  await expect(page.getByRole('dialog', { name: 'Hanoi' })).toBeVisible()
})

test('the cards can be seen at once, however many tools are explained below', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 })
  await open(page)
  await loadSave(page, busyGame())
  await page.getByRole('button', { name: 'How to play' }).click()
  const cards = page.getByRole('dialog', { name: 'Minesweeper' })
  await expect(cards.getByRole('listitem').first()).toBeInViewport()
  await still(page)
  await expect(cards.getByRole('button', { name: 'Let’s play' })).toBeInViewport({ ratio: 1 })
  expect(await cards.evaluate((dialog) => dialog.scrollTop)).toBe(0)
})

test('the key list follows the active grid and only shows Turbo where it works', async ({
  page,
}) => {
  await open(page, '/', { save: busyGame() })
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'New tower' }).click()
  await expect(page.locator('[data-peg]')).toHaveCount(4)
  await page.getByRole('button', { name: 'How to play' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('1 2 3 4', { exact: true })).toBeVisible()
  await expect(dialog.getByText('C', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await openMenu(page, 'Keys')
  const keys = (name: string) =>
    dialog.locator('.keys').filter({ has: page.getByRole('heading', { name, exact: true }) })
  await expect(keys('Sudoku')).toContainText('1–4')
  await expect(keys('Hanoi')).toContainText('1 2 3 4')
  await expect(keys('Snake')).not.toContainText('Turbo')
  await expect(dialog.getByText('C', { exact: true })).toHaveCount(7)
})

test('a new tool comes with one tip', async ({ page }) => {
  const stock = { ore: 0, alloy: 1e9, hours: 0, charge: 0 }
  const few = busyGame({ owned: { mergeHammer: 1 }, stock })
  await open(page)
  await loadSave(page, few)
  await go(page, '2048')
  await upgrade(page, 'mergeHammer').click()
  const tip = page.locator('[data-tip="mergeHammer"]')
  await expect(tip).toContainText('Pick the hammer')
  // It belongs to its game, and goes as soon as the tool is used.
  await go(page, 'Minesweeper')
  await expect(tip).toBeHidden()
  await go(page, '2048')
  await expect(tip).toBeVisible()
  await page.keyboard.press('h')
  await page.locator('[data-smash]').first().click()
  await expect(tip).toBeHidden()

  await upgrade(page, 'mergeSeeds').click()
  await expect(page.locator('[data-tip="mergeSeeds"]')).toBeVisible()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.locator('[data-tip]')).toHaveCount(0)

  // Whoever has to buy them again knows them already, also after a reload.
  await loadSave(page, few)
  await reload(page)
  await go(page, '2048')
  await upgrade(page, 'mergeHammer').click()
  await upgrade(page, 'mergeSeeds').click()
  await calm(page)
  await expect(page.locator('[data-tip]')).toHaveCount(0)
})

test('using Undo in Hanoi leaves the 2048 Undo tip alone', async ({ page }) => {
  await open(page, '/', { save: busyGame({ owned: { mergeUndo: 1 } }) })
  await go(page, '2048')
  await upgrade(page, 'mergeUndo').click()
  const tip = page.locator('[data-tip="mergeUndo"]')
  await expect(tip).toBeVisible()
  await go(page, 'Hanoi')
  await page.getByRole('button', { name: 'New tower' }).click()
  await expect(page.getByText(/^Moves 0 · Target /)).toBeVisible()
  await page.locator('[data-peg]:not([aria-label*="empty"])').first().click()
  await page.locator('[data-peg][aria-label*="empty"]').first().click()
  await expect(page.getByText(/^Moves 1 · Target /)).toBeVisible()
  await page.keyboard.press('u')
  await expect(page.getByText(/^Moves 0 · Target /)).toBeVisible()
  await go(page, '2048')
  await expect(tip).toBeVisible()
})

test('a refused purchase cannot teach a tool the player never got', async ({ page }) => {
  await open(page, '/', { save: busyGame({ owned: { mergeHammer: 1 } }) })
  await go(page, '2048')
  // Simulate the worker rejecting a stale offer by asking for a desk we already own.
  await page.evaluate(() => {
    const send = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (
      message,
      options?: StructuredSerializeOptions | Transferable[],
    ) {
      if (message.action?.buy === 'mergeHammer')
        message = { type: 'act', action: { buy: 'mergeDesk' } }
      send.call(this, message, Array.isArray(options) ? { transfer: options } : options)
    }
  })
  await upgrade(page, 'mergeHammer').click()
  await calm(page)
  await expect(page.locator('[data-tip]')).toHaveCount(0)
})

test('chips explain themselves', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  const fuses = page.getByRole('button', { name: '2 fuses' })
  await fuses.click()
  await expect(
    page.getByText('Each fuse left on this board turns a mine you hit into a flag.'),
  ).toBeVisible()
  await fuses.click()
  await expect(
    page.getByText('Each fuse left on this board turns a mine you hit into a flag.'),
  ).toBeHidden()
  await page.getByRole('button', { name: 'Auto-flag' }).click()
  await expect(page.getByText('they are flagged for you')).toBeVisible()
})

test('a chip stays open as its wording changes', async ({ page }) => {
  await open(page, '/', { save: busyGame() })
  await page.getByRole('button', { name: '2 fuses' }).click()
  const expanded = page.locator('.chips button[aria-expanded="true"]')
  await expect(expanded).toHaveCount(1)
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '简体中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', /^zh/)
  await expect(expanded).toHaveCount(1)
  await expect(expanded).toContainText('2')
})

test('a streak tells what can halve it in this game, if anything can', async ({ page }) => {
  await open(page)
  const save = unpack(busyGame())
  save.game.build.form.streak = 6
  await loadSave(page, pack(save))
  const streak = page.getByRole('button', { name: 'Streak 6' })
  for (const [game, risk] of [
    ['Minesweeper', 'Losing the board blows half'],
    ['Hanoi', 'Nothing here can hurt it'],
    ['Sudoku', 'A failed grid halves it'],
    ['Nonogram', 'A failed picture halves it'],
    ['Pipes', 'Nothing here can hurt it'],
  ] as const) {
    await go(page, game)
    await streak.click()
    await expect(page.getByText(risk), game).toBeVisible()
  }
})

test('a helper plays the board on its own, until it is switched off', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ owned: { minesHelper: 4, minesLogic: 3, minesNext: 1 } }))
  await expect(page.getByRole('heading', { name: 'Quarry #2' })).toBeVisible()
  const helper = page.getByRole('switch', { name: 'Copilot' })
  await expect(helper).not.toBeChecked()
  await pass(page, 10)
  await expect(page.getByRole('heading', { name: 'Quarry #2' }), 'nobody plays').toBeVisible()
  await helper.click()
  await expect(helper).toBeChecked()
  await pass(page, 20)
  await expect(page.getByRole('heading', { name: /Quarry #([3-9]|\d\d)/ })).toBeVisible()
  await helper.click()
  await expect(helper).not.toBeChecked()
  const left = await board(page)
  await pass(page, 20)
  expect(await board(page)).toEqual(left)
})

test('the shop shows the nearest tools, and says what a win has paid', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click()
  const gain = page.locator('[data-gain="ore"]')
  await expect(gain).toHaveText('+216 sand')
  await expect(stock(page, 'ore')).toHaveText('216')
  await pass(page, 2)
  await expect(gain).toBeHidden()
  await loadSave(page, busyGame())
  const tools = page.locator('[data-upgrade].tool')
  await expect(tools).toHaveCount(4)
  const more = page.getByRole('button', { name: /^Show \d+ more \d+ affordable$/ })
  const hint = await more.innerText()
  await more.click()
  await expect(tools.nth(4)).toBeFocused()
  const affordable = await tools.evaluateAll(
    (buttons) => buttons.slice(4).filter((button) => !button.classList.contains('dear')).length,
  )
  expect(affordable).toBeGreaterThan(0)
  expect(hint).toContain(`${affordable} affordable`)
  await page.getByRole('button', { name: 'Show fewer tools' }).click()
  await expect(tools).toHaveCount(4)
  await expect(more).toBeFocused()
})

test('the agents stay right under the board, however long the shop is', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  const rest = page.getByRole('button', { name: /^Show \d+ more \d+ affordable$/ })
  await expect(rest).toBeVisible()
  await still(page)
  // Measured on the page, because a click may scroll it.
  const edges = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const { top, bottom } = element.getBoundingClientRect()
      return { top: top + scrollY, bottom: bottom + scrollY }
    })
  const before = await edges('main .bots')
  expect(before.top - (await edges('main .board')).bottom).toBeLessThan(40)
  const column = [
    await edges('main .top'),
    await edges('main .top ~ .controls'),
    await edges('main .notes'),
  ]
  for (const [at, { top }] of column.slice(1).entries()) {
    expect(top, 'nothing overlaps').toBeGreaterThan(column[at]!.bottom)
  }
  await rest.click()
  await expect(page.locator('[data-upgrade].tool').nth(5)).toBeVisible()
  await still(page)
  expect((await edges('main .bots')).top).toBeCloseTo(before.top, 1)
})

test('a dialog stays where it was scrolled to while the game goes on', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ helping: true }))
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Snake' })).toBeVisible()
  await page.setViewportSize({ width: 800, height: 420 })
  await openMenu(page, 'About')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await still(page)
  await menu.evaluate((dialog) => (dialog.scrollTop = 200))
  await pass(page, 20)
  await still(page)
  expect(await menu.evaluate((dialog) => dialog.scrollTop)).toBe(200)
})
