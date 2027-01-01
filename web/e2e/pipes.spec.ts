import { expect, type Page } from '@playwright/test'
import { board, busyGame, calm, cell, go, loadSave, open, stock, test, upgrade } from './helpers'

const SIDE = 5
const names = ['up', 'right', 'down', 'left']
const status = (page: Page) => page.getByRole('status').first()
const turned = (ends: number) => ((ends << 1) | (ends >> 3)) & 15

/** An untouched board of 5 by 5. */
async function openPipes(page: Page, owned: Record<string, number> = {}, flow = 0) {
  await open(page)
  const stock = { ore: 1e9, alloy: 1e9, hours: 1e9, charge: 1e9, insight: 1e9, flow }
  await loadSave(page, busyGame({ stock, owned: { pipesCrew: 0, ...owned } }))
  await go(page, 'Pipes')
  await expect(page.getByRole('grid', { name: 'Pipes, 5 by 5' })).toBeVisible()
}

/** The sides that each pipe leads to, as bits. */
const tiles = async (page: Page) =>
  (await board(page)).map((name) =>
    names.reduce((ends, side, bit) => (name.includes(side) ? ends | (1 << bit) : ends), 0),
  )

const isConnected = (tiles: number[]) => {
  const seen = new Set([12])
  for (const at of seen) {
    const steps = [-SIDE, 1, SIDE, -1]
    steps.forEach((step, side) => tiles[at]! & (1 << side) && seen.add(at + step))
  }
  return seen.size === tiles.length
}

/** Turns each tile so that it fits those above and to the left, and tries on. */
function solve(tiles: number[], at = 0): number[] | undefined {
  if (at === tiles.length) return isConnected(tiles) ? tiles : undefined
  const [row, column] = [Math.floor(at / SIDE), at % SIDE]
  const up = row > 0 && (tiles[at - SIDE]! & 4) > 0
  const left = column > 0 && (tiles[at - 1]! & 2) > 0
  let ends = tiles[at]!
  for (let turn = 0; turn < 4; turn++, ends = turned(ends)) {
    const fits =
      (ends & 1) > 0 === up &&
      (ends & 8) > 0 === left &&
      !(column === SIDE - 1 && ends & 2) &&
      !(row === SIDE - 1 && ends & 4)
    const solved = fits && solve(tiles.with(at, ends), at + 1)
    if (solved) return solved
  }
  return undefined
}

/** How often each tile has to be turned. */
async function plan(page: Page) {
  const now = await tiles(page)
  return solve(now)!.map((aim, at) => {
    let turns = 0
    for (let ends = now[at]!; ends !== aim; ends = turned(ends)) turns++
    return turns
  })
}

test('a board can be solved by touch or mouse', async ({ page }) => {
  await openPipes(page)
  const turns = await plan(page)
  for (const [at, times] of turns.entries()) {
    for (let turn = 0; turn < times; turn++) await cell(page, at).click()
  }
  await expect(status(page)).toHaveText(/^(Perfect: d|D)one in \d+ turns/)
  await expect(stock(page, 'flow')).not.toHaveText('0')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Switchboard #2' })).toBeVisible()
})

test('a board can be solved with the keyboard', async ({ page }) => {
  await openPipes(page)
  const turns = await plan(page)
  await cell(page, 0).focus()
  for (const [at, times] of turns.entries()) {
    if (at > 0) await page.keyboard.press(at % SIDE === 0 ? 'ArrowDown' : 'ArrowRight')
    if (at % SIDE === 0) await page.keyboard.press('Home')
    for (let turn = 0; turn < times; turn++) await page.keyboard.press('Enter')
  }
  await expect(status(page)).toHaveText(/^(Perfect: d|D)one in \d+ turns/)
})

test('tiles turn left, and an adapter fits anywhere', async ({ page }) => {
  await openPipes(page, {
    pipesTurn: 1,
    pipesSnug: 1,
    pipesWorks: 1,
    pipesPatch: 1,
    pipesRubber: 1,
  })
  const before = await tiles(page)
  const corner = before.findIndex((ends) => [3, 6, 12, 9].includes(ends))
  expect(corner).toBeGreaterThanOrEqual(0)
  await cell(page, corner).click()
  // Others may turn by themselves, but this one stays the way it was put.
  const lies = async () => {
    await calm(page)
    return (await tiles(page))[corner]
  }
  expect(await lies()).toBe(turned(before[corner]!))
  await page.keyboard.press('q')
  expect(await lies()).toBe(before[corner])
  // The other button of the mouse always does the opposite of the tool.
  await cell(page, corner).click({ button: 'right' })
  expect(turned((await lies())!)).toBe(before[corner])
  await page.locator('label', { hasText: 'Left' }).click()
  await cell(page, corner).click({ button: 'right' })
  expect(await lies()).toBe(before[corner])
  await cell(page, corner).click()
  expect(turned((await lies())!)).toBe(before[corner])
  await expect(page.getByText('Adapter (1)')).toBeVisible()
  await page.keyboard.press('r')
  await cell(page, corner).click()
  await expect(cell(page, corner)).toHaveAccessibleName(/adapter/)
  await expect(page.getByRole('radio', { name: 'Adapter (0)' })).toBeDisabled()
})

test('a straight pipe turns in the direction selected on the tool', async ({ page }) => {
  await openPipes(page, { pipesTurn: 1 })
  const straight = (await tiles(page)).findIndex((ends) => ends === 5 || ends === 10)
  expect(straight).toBeGreaterThanOrEqual(0)
  const pipe = cell(page, straight)
  const turns = () =>
    pipe
      .locator('svg')
      .first()
      .evaluate((svg) => Number(svg.style.getPropertyValue('--quarters')))
  await page.locator('label', { hasText: 'Left' }).click()
  await pipe.click()
  await expect.poll(turns).toBe(-1)
  await pipe.click({ button: 'right' })
  await expect.poll(turns).toBe(0)
})

test('the pipeline can be laid through any games', async ({ page }) => {
  await openPipes(page, { pipesTurn: 1, pipesSnug: 1, pipesWorks: 1, pipesCrew: 2 }, 1e11)
  await upgrade(page, 'main').click()
  const main = page.getByRole('region', { name: 'Pipeline' })
  const stops = main.getByRole('listitem')
  await expect(stops).toHaveText([/Sudoku/, /Minesweeper/, /2048.*4 agents upstream/])
  await main.getByRole('button', { name: 'Move 2048 upstream' }).click()
  await expect(stops).toHaveText([/Sudoku/, /2048/, /Minesweeper/])
  await expect(main.getByRole('button', { name: 'Move 2048 upstream' })).toBeFocused()
  await main.getByRole('button', { name: 'Take Sudoku out of the pipeline' }).click()
  await main.getByRole('button', { name: 'Pipes' }).click()
  await expect(stops).toHaveText([/2048/, /Minesweeper/, /Pipes/])
  await go(page, 'Minesweeper')
  await expect(page.getByText(/Pipeline ×/)).toBeVisible()
})
