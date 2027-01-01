import { expect, type Page } from '@playwright/test'
import { busyGame, cell, faults, go, loadSave, open, pack, stock, test, unpack } from './helpers'

const finished = { number: 40, acclaim: 1_200_000_000, lifetime: 1.2e35, can_forget: true }
const perk = (page: Page, id: string) => page.locator(`[data-perk="${id}"]`)
const twist = (page: Page, id: string) => page.locator(`[data-twist="${id}"]`)

/** Turns to a second volume in which every game is open. */
async function turn(page: Page, game: string) {
  await open(page)
  await loadSave(page, busyGame({ editions: finished }))
  await go(page, 'Training')
  await perk(page, 'openDoors').click()
  await twist(page, game).click()
  const start = page.getByRole('button', { name: 'Hand over to Generation 2' })
  await start.click()
  await expect(page.getByText('Memories, stickers, traits and bugs stay')).toBeVisible()
  await start.click()
  await expect(page.getByRole('heading', { name: 'Generation 2' })).toBeVisible()
}

test('the training warning matches how tools actually come back', async ({ page }) => {
  await open(page)
  const train = page.getByRole('button', { name: 'Train a new version' })
  for (const [checkpoint, town, note] of [
    [false, false, 'buy back tools at a discount'],
    [false, true, 'reclaim tools for free'],
    [true, true, 'You keep your tools'],
  ] as const) {
    const save = unpack(busyGame())
    save.game.editions.lifetime = 1e16
    if (checkpoint) save.game.volumes = { number: 2, perks: ['keepsakes'], twisted: ['mines'] }
    save.game.gallery = { hung: [0, 0, 0, 0, 0, town ? 6 : 0], easel: null }
    await loadSave(page, pack(save))
    await go(page, 'Training')
    await train.click()
    await expect(page.getByText('Start afresh for')).toContainText(note)
    await page.getByRole('button', { name: 'Not yet' }).click()
  }
})

test('a generation can be looked at before it is finished', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Training')
  await expect(page.getByRole('heading', { name: 'Generation 1' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hand over to Generation 2' })).toBeHidden()
  await page.getByText('What will be passed on?').click()
  await expect(perk(page, 'guild')).toBeVisible()
  await expect(perk(page, 'guild').getByRole('radio')).toBeDisabled()
})

test('a finished generation passes on a trait and a bug', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ editions: finished }))
  await go(page, 'Training')
  const start = page.getByRole('button', { name: 'Hand over to Generation 2' })
  await expect(start).toBeDisabled()
  await perk(page, 'renown').click()
  await expect(start).toBeDisabled()
  await twist(page, 'mines').click()
  expect(await faults(page)).toEqual([])
  await start.click()
  const warning = page.getByRole('group', { name: /Skills and parameters reset/ })
  await expect(warning).toContainText('Overparameterized')
  await expect(warning).toContainText('Minesweeper')
  await expect(warning).toContainText('No bounds check')
  // A different permanent choice deserves a fresh confirmation.
  await twist(page, 'merge').click()
  await expect(warning).toBeHidden()
  await twist(page, 'mines').click()
  await start.click()
  await page.getByRole('button', { name: 'Not yet' }).click()
  await expect(page.getByRole('heading', { name: 'Generation 1' })).toBeVisible()
  await start.click()
  await start.click()
  await expect(page.getByRole('heading', { name: 'Generation 2' })).toBeVisible()
  await expect(page.getByText('Twice as many parameters.').first()).toBeVisible()
  await expect(page.getByRole('navigation').getByRole('button')).toHaveText([
    'Minesweeper',
    'Arrows',
    'Training',
  ])
  await expect(stock(page, 'ore')).toHaveText('0')

  await go(page, 'Minesweeper')
  await page.getByRole('button', { name: 'Bug: No bounds check' }).click()
  await expect(page.getByText('Opposite edges touch')).toBeVisible()
  // The square beyond the bottom edge is the first one again.
  await expect(page.locator('[data-beyond="0"]')).toHaveCount(3)
  await page.locator('[data-beyond="0"]').last().click()
  await expect(cell(page, 0)).toHaveAccessibleName(/clear/)
  // Every clear square has opened all eight around it, across the edges as well.
  await expect(cell(page, 63)).not.toHaveAccessibleName(/covered/)
  await cell(page, 0).focus()
  await page.keyboard.press('ArrowUp')
  await expect(cell(page, 56)).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(cell(page, 63)).toBeFocused()
  await page.getByRole('button', { name: 'How to play' }).click()
  await expect(page.getByRole('dialog').getByText('Opposite edges touch')).toBeVisible()
})

test('bugs are never fixed', async ({ page }) => {
  await open(page)
  const save = unpack(busyGame({ editions: finished }))
  save.game.volumes = { number: 2, perks: ['openDoors'], twisted: ['mines'] }
  await loadSave(page, pack(save))
  await go(page, 'Training')
  const bug = (game: string) => page.locator(`[data-bug="${game}"]`)
  await expect(bug('mines')).toContainText('Bug ×3')
  await expect(twist(page, 'mines'), 'it has one already').toHaveCount(0)
  await perk(page, 'masters').click()
  await twist(page, 'merge').click()
  const start = page.getByRole('button', { name: 'Hand over to Generation 3' })
  await start.click()
  await start.click()
  await expect(bug('merge')).toContainText('Bug ×3')
  await expect(bug('mines')).toContainText('Bug ×1.5')
  await go(page, 'Minesweeper')
  await expect(page.getByRole('button', { name: 'Bug: No bounds check' })).toBeVisible()
})

test('once every game has a bug, there is nothing left to break', async ({ page }) => {
  await open(page)
  const save = unpack(busyGame({ editions: { ...finished, acclaim: 5e14 } }))
  const perks = ['keepsakes', 'openDoors', 'masters', 'guild', 'inForm', 'renown', 'echo']
  const twisted = ['merge', 'tower', 'snake', 'sudoku', 'pipes', 'nonogram', 'mines', 'arrows']
  save.game.volumes = { number: 9, perks, twisted }
  await loadSave(page, pack(save))
  await go(page, 'Training')
  await expect(page.locator('[data-bug]')).toHaveCount(8)
  await expect(page.getByText('nothing left to break')).toBeVisible()
  const start = page.getByRole('button', { name: 'Hand over to Generation 10' })
  await start.click()
  await start.click()
  await expect(page.getByRole('heading', { name: 'Generation 10' })).toBeVisible()
  await expect(page.locator('[data-bug]')).toHaveCount(8)
})

test('players are told where the game ends for now', async ({ page }) => {
  await open(page)
  const save = unpack(busyGame({ editions: { ...finished, acclaim: 500_000_000_000 } }))
  const perks = ['keepsakes', 'openDoors', 'masters', 'guild', 'inForm', 'renown', 'echo']
  const twisted = ['merge', 'tower', 'snake', 'sudoku', 'pipes', 'nonogram', 'mines']
  save.game.volumes = { number: 8, perks, twisted }
  await loadSave(page, pack(save))
  await go(page, 'Training')
  await expect(page.getByText('Slow on purpose')).toBeHidden()
  await twist(page, 'arrows').click()
  const start = page.getByRole('button', { name: 'Hand over to Generation 9' })
  await start.click()
  await start.click()
  const told = page.getByRole('dialog', { name: 'This is as far as it goes, for now' })
  await expect(told.getByRole('button', { name: 'Open GitHub' })).toBeVisible()
  expect(await faults(page)).toEqual([])
  await told.getByRole('button', { name: 'Keep going' }).click()
  await expect(told).toBeHidden()
  await expect(page.getByText('Slow on purpose')).toBeVisible()
  await go(page, 'Arrows')
  await expect(page.getByRole('button', { name: 'Bug: Deadlock' })).toBeVisible()
  await expect(page.getByRole('button', { name: /tied to another/ }).first()).toBeVisible()
})

test('disks stay next door', async ({ page }) => {
  await turn(page, 'tower')
  await go(page, 'Hanoi')
  const peg = (number: number) => page.locator(`[data-peg="${number - 1}"]`)
  // Every tower goes from one end to the other, but either may come first.
  const from = (await peg(1).getAttribute('aria-label'))!.includes('empty') ? 3 : 1
  await peg(from).click()
  await peg(4 - from).click()
  await expect(peg(from)).toHaveAttribute('aria-pressed', 'true')
  await peg(2).click()
  await expect(peg(2)).toHaveAccessibleName(/^Peg 2, disks 1 from the bottom/)
})

test('pipes go round', async ({ page }) => {
  await turn(page, 'pipes')
  await go(page, 'Pipes')
  await expect(page.locator('[data-beyond]')).toHaveCount(10)
  const before = await cell(page, 0).getAttribute('aria-label')
  await page.locator('[data-beyond="0"]').click()
  await expect(cell(page, 0)).not.toHaveAccessibleName(before!)
})

test('a snake turns around with every bite', async ({ page }) => {
  await turn(page, 'snake')
  await go(page, 'Snake')
  await page.getByText('My pace').click()
  const court = page.locator('[data-head]')
  const head = async () => Number(await court.getAttribute('data-head'))
  const words = (await page.getByText(/Food at row/).textContent())!
  const [y, x] = words
    .match(/Food at row (\d+), column (\d+)/)!
    .slice(1)
    .map((at) => Number(at) - 1)
  const [row, column] = [Math.floor((await head()) / 10), (await head()) % 10]
  // It sets out to the right, so it can't go straight back.
  const behind = y === row && x! < column
  const keys = [
    ...Array<string>(behind ? 1 : Math.max(0, row - y!)).fill('ArrowUp'),
    ...Array<string>(Math.max(0, y! - row)).fill('ArrowDown'),
    ...Array<string>(Math.max(0, column - x!)).fill('ArrowLeft'),
    ...Array<string>(Math.max(0, x! - column)).fill('ArrowRight'),
    ...(behind ? ['ArrowDown'] : []),
  ]
  for (const key of keys) {
    const before = await head()
    await page.keyboard.press(key)
    await expect.poll(head).not.toBe(before)
  }
  await expect(stock(page, 'charge')).not.toHaveText('0')
  expect(await head()).not.toBe(y! * 10 + x!)
})

test('grids show their diagonals, and pictures lose clues', async ({ page }) => {
  await turn(page, 'sudoku')
  await go(page, 'Sudoku')
  await expect(page.getByRole('button', { name: 'Bug: Scope creep' })).toBeVisible()
  await expect(page.locator('.slants')).toBeVisible()
  await turn(page, 'nonogram')
  await go(page, 'Nonogram')
  await expect(page.getByText('?', { exact: true }).nth(1)).toBeVisible()
  await expect(page.locator('[aria-label$="not told"]').first()).toBeVisible()
})
