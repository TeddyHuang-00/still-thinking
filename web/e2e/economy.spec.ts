import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  NOW,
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
  await calm(page)
  await expect(stock(page, 'ore')).toHaveText('216')

  await upgrade(page, 'minesYield').click()
  await expect(upgrade(page, 'minesYield')).toContainText('×1.5 → ×2 sand')
  await expect(page.getByText('Pay ×1.5')).toBeVisible()
})

test('the first affordable upgrade is reachable from the board without a surprise purchase', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await open(page, '/', { save: almostSolved() })
  const hint = page.getByRole('button', { name: 'See first upgrade · Purer quartz' })
  await expect(hint).toBeHidden()
  await cell(page, 63).click()
  await expect(hint).toBeInViewport()
  await hint.click()
  const quartz = upgrade(page, 'minesYield')
  await expect(quartz).toBeFocused()
  await expect(quartz).toBeInViewport()
  await expect(quartz).toHaveCSS('outline-style', 'solid')
  await expect(stock(page, 'ore')).toHaveText('216')
  await page.keyboard.press('Enter')
  await expect(stock(page, 'ore')).toHaveText('156')
  await expect(hint).toBeHidden()
  await expect(quartz).toContainText('Fancy sand!')
  await pass(page, 5)
  await expect(quartz).not.toContainText('Fancy sand!')
})

test('the haul can still be banked on an untouched board', async ({ page }) => {
  await open(page, '/', { save: busyGame({ stock: { ore: 0 }, owned: { minesOpening: 0 } }) })
  await page.getByRole('button', { name: 'Next board pays ×1.5' }).click()
  await expect(page.getByText('Dig anywhere. The first dig is safe.')).toBeVisible()
  await page.getByRole('button', { name: 'Bank 5,531 sand' }).click()
  await expect(stock(page, 'ore')).toHaveText(/^5,\d+$/)
  await expect(page.getByRole('button', { name: /^Bank/ })).toBeHidden()
})

test('a chain of wins can be banked', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: { ore: 0, alloy: 0, hours: 0, charge: 0 } }))
  await expect(page.getByRole('button', { name: 'Next board pays ×1.5' })).toBeVisible()
  await page.getByRole('button', { name: 'Bank 5,531 sand' }).click()
  await expect(stock(page, 'ore')).toHaveText(/^5,\d+$/)
  await expect(page.getByRole('button', { name: /^Bank/ })).toBeHidden()
})

test('agents and the Uptime offer show the same effective time away', async ({ page }) => {
  await open(page)
  const save = unpack(busyGame())
  save.game.gallery = { hung: [0, 0, 0, 2, 0, 0], easel: null }
  await loadSave(page, pack(save))
  await go(page, 'Hanoi')
  await expect(upgrade(page, 'nights')).toContainText('14 → 18 h')
  await expect(page.getByText('Up to 14h while away', { exact: true })).toBeVisible()
  await upgrade(page, 'nights').click()
  await expect(page.getByText('Up to 18h while away', { exact: true })).toBeVisible()

  save.game.gallery.hung[3] = 6
  await loadSave(page, pack(save))
  await go(page, 'Hanoi')
  await expect(upgrade(page, 'nights')).toContainText('No time limit')
  await expect(page.getByText('No time limit', { exact: true })).toBeVisible()
})

test('agents play real boards and earn while time passes', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: { ore: 0, alloy: 0, hours: 0, charge: 0 } }))
  await expect(page.getByRole('heading', { name: 'Your 2 agents' })).toBeVisible()
  await expect(upgrade(page, 'minesYield')).toContainText(/in \d+/)
  const bot = page.locator('canvas').first()
  const picture = () => bot.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  const before = await picture()
  await pass(page, 2)
  await expect.poll(picture).not.toBe(before)
  // Merges pay at once, but Minesweeper only when a board ends.
  await pass(page, 10)
  await expect(stock(page, 'alloy')).not.toHaveText('0')
})

test('offscreen agents earn without repainting and catch up when scrolled back', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 568 })
  await open(page, '/', { save: busyGame({ stock: { alloy: 0 } }) })
  const board = page.locator('canvas').first()
  const picture = () => board.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await board.scrollIntoViewIfNeeded()
  await expect
    .poll(() => board.evaluate((canvas: HTMLCanvasElement) => canvas.width === canvas.height))
    .toBe(true)
  await still(page)
  const first = await picture()
  await page.evaluate(() => window.scrollTo(0, 0))
  await still(page)
  await expect(board).not.toBeInViewport()
  await pass(page, 10)
  await expect(stock(page, 'alloy')).not.toHaveText('0')
  expect((await picture()) === first).toBe(true)
  await board.scrollIntoViewIfNeeded()
  await expect.poll(async () => (await picture()) !== first).toBe(true)
})

test('the boards of agents stay square at any size', async ({ page }) => {
  await open(page)
  // A canvas starts out 300 pixels wide, so one of that size looks as if it had been set up.
  const width = await page.evaluate(() => 300 / devicePixelRatio)
  await page.addStyleTag({ content: `canvas { width: ${width}px !important }` })
  await loadSave(page, busyGame())
  const pixels = () =>
    page
      .locator('canvas')
      .first()
      .evaluate((canvas: HTMLCanvasElement) => [canvas.width, canvas.height])
  await expect.poll(pixels).toEqual([300, 300])
  // No worker tick is needed to follow a new size.
  await page.addStyleTag({ content: `canvas { width: ${width / 2}px !important }` })
  await expect.poll(pixels).toEqual([150, 150])
  // Zooming out can leave fewer physical pixels than there are cells in a row.
  await page.addStyleTag({ content: `canvas { width: ${width / 50}px !important }` })
  await expect.poll(pixels).not.toEqual([150, 150])
  const [w, h] = await pixels()
  expect(w).toBe(h)
  expect(w).toBeGreaterThan(6)
})

test.describe('on a real clock', () => {
  test.use({ held: false })

  test('time passes by itself', async ({ page }) => {
    await open(page)
    const nothing = { ore: 0, alloy: 0, hours: 0, charge: 0 }
    await loadSave(page, busyGame({ clock: Date.now(), stock: nothing }))
    await expect(stock(page, 'alloy')).not.toHaveText('0')
    const earned = await stock(page, 'alloy').innerText()
    await expect(stock(page, 'alloy')).not.toHaveText(earned)
  })
})

test('time away is worked and reported', async ({ page }) => {
  await open(page)
  const hours = 3600 * 1000
  await loadSave(page, busyGame({ clock: NOW - 30 * hours }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report).toContainText('You were gone for 1d 6h. Your agents worked for 12h of it.')
  await expect(report).toContainText('Silicon')
  await report.getByRole('button', { name: 'Carry on' }).click()
  await expect(report).toBeHidden()
})

test('time away accounts for sand spent by the 2048 agents', async ({ page }) => {
  await open(page)
  const save = unpack(
    busyGame({
      clock: NOW - 10 * 60_000,
      owned: { minesYield: 0, minesPace: 0, mergePace: 15, mergeCrew: 8 },
      stock: { ore: 1e7 },
    }),
  )
  const merge = save.game.crews.merge
  merge.bots = Array(8).fill(merge.bots[0])
  await loadSave(page, pack(save))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  const sand = report.locator('dl > div').filter({ hasText: 'Sand' })
  await expect(sand.getByRole('definition')).toHaveText(/^−[1-9]/)
  await expect(report).toContainText(/spent .* sand on 2048 boards/)
  await expect(report.getByRole('definition').nth(1)).toHaveText(/^\+/)
})

test('a short absence is not reported', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ clock: NOW - 121 * 1000 }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report).toContainText('You were gone for 2m')
  await report.getByRole('button', { name: 'Carry on' }).click()
  await expect(report).toBeHidden()
  await loadSave(page, busyGame({ clock: NOW - 119 * 1000 }))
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

const skilled = { number: 5, acclaim: 5e6, lifetime: 1e26, can_forget: true }
const talent = (page: Page, id: string) => page.locator(`[data-talent="${id}"]`)

test('unlearning shows the refund and protects the one reset until confirmed', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Training')
  const learn = talent(page, 'streak')
  const reset = page.getByRole('button', { name: 'Unlearn everything' })
  await learn.click()
  await expect(page.getByText('4 to spend')).toBeVisible()
  await reset.click()
  await expect(page.getByText(/get 3 parameters back/)).toContainText('once')
  await expect(page.getByRole('button', { name: 'Not yet' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(reset).toBeFocused()
  await expect(learn).toContainText('Learnt')
  await reset.click()
  await reset.click()
  await expect(page.getByText('7 to spend')).toBeVisible()
  await learn.click()
  await expect(learn).toContainText('Learnt')
  await expect(reset).toBeHidden()
})

test('nothing is left to spend once every skill is learnt', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ editions: skilled }))
  await go(page, 'Training')
  await expect(talent(page, 'finish'), 'comes after the others').toBeHidden()
  await talent(page, 'streak').click()
  await expect(talent(page, 'streak')).toContainText('Learnt')
  await expect(page.getByRole('button', { name: 'Unlearn everything' })).toBeVisible()
  await page.getByRole('button', { name: 'Learn all of these' }).click()
  await expect(page.getByText('All learnt', { exact: true })).toBeVisible()
  await expect(page.locator('[data-talent]')).toHaveCount(27)
  await expect(page.getByText('to spend')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Unlearn everything' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Learn all of these' })).toBeHidden()
})

test('boards grow by themselves, unless that is switched off', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ editions: skilled, owned: { minesPlots: 4, minesOpening: 0 } }))
  const size = (name: string) =>
    page.getByRole('group', { name: 'Board size' }).getByRole('radio', { name })
  const next = async () => {
    await page.keyboard.press('n')
    await calm(page)
  }
  await next()
  await expect(size('Medium')).toBeChecked()

  await go(page, 'Training')
  await talent(page, 'growth').click()
  await expect(talent(page, 'growth')).toHaveAttribute('aria-checked', 'true')
  await go(page, 'Minesweeper')
  await next()
  await expect(size('Expert')).toBeChecked()
  // Whoever wants another size keeps it.
  await page.getByRole('group', { name: 'Board size' }).getByText('Small').click()
  await expect(size('Small')).toBeChecked()
  await next()
  await expect(size('Small')).toBeChecked()

  await go(page, 'Training')
  await talent(page, 'growth').click()
  await expect(talent(page, 'growth')).toHaveAttribute('aria-checked', 'false')
  await expect(talent(page, 'growth')).toContainText('Off')
})

test('one press buys everything there is enough for', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ editions: skilled }))
  await expect(page.getByRole('button', { name: /^Accept all/ })).toBeHidden()
  await go(page, 'Training')
  await talent(page, 'bulk').click()
  await go(page, 'Minesweeper')
  const all = page.getByRole('button', { name: /^Accept all/ })
  await expect(all).toBeEnabled()
  const before = await all.textContent()
  await all.click()
  // Numbers can be raised again and again, so there may soon be enough for another.
  await expect(all).not.toHaveText(before!)
})

test('large numbers are written the way the player likes', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ stock: { ore: 1.5e20 } }))
  await expect(stock(page, 'ore')).toHaveText('1.50e20')
  await openMenu(page, 'Look')
  // All at once, without a reload, and also what is behind the menu.
  for (const [name, written] of [
    ['Names', '150 Qi'],
    ['Engineering', '150e18'],
    ['Letters', '150ab'],
  ] as const) {
    await page.getByRole('radio', { name: new RegExp(`^${name}`) }).check({ force: true })
    await expect(stock(page, 'ore')).toHaveText(written)
  }
  await reload(page)
  await expect(stock(page, 'ore')).toHaveText('150ab')
})
