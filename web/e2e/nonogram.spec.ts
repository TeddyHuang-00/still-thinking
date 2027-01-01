import { expect, type Page } from '@playwright/test'
import { board, busyGame, calm, cell, go, loadSave, open, still, stock, test } from './helpers'

const SIDE = 5
const status = (page: Page) => page.getByRole('status').first()

/** An untouched picture of 5 by 5. */
async function openNonogram(page: Page, owned: Record<string, number> = {}, plates = 0) {
  await open(page)
  const stock = { ore: 1e9, alloy: 1e9, hours: 1e9, charge: 1e9, insight: 1e9, flow: 1e9, plates }
  await loadSave(page, busyGame({ stock, owned: { nonogramCrew: 0, ...owned } }))
  await go(page, 'Nonogram')
  await expect(page.getByRole('grid', { name: 'Nonogram, 5 by 5' })).toBeVisible()
}

test('a single crossed square counts as progress', async ({ page }) => {
  await openNonogram(page)
  await cell(page, 0).click({ button: 'right' })
  await calm(page)
  const before = await board(page)
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Keep playing' }).click()
  expect(await board(page)).toEqual(before)
})

async function clues(page: Page) {
  await calm(page)
  const names = (role: 'rowheader' | 'columnheader') =>
    page.getByRole(role).evaluateAll((all) => all.map((clue) => clue.getAttribute('aria-label')!))
  const blocks = (name: string) => (name.split(': ')[1]!.match(/\d+/g) ?? []).map(Number)
  const [rows, columns] = [await names('rowheader'), await names('columnheader')]
  return { rows: rows.map(blocks), columns: columns.map(blocks) }
}

const blocksOf = (line: boolean[]) =>
  (line.map(Number).join('').match(/1+/g) ?? []).map((run) => run.length)

/** Tries every way to paint each row. */
function solve({ rows, columns }: Awaited<ReturnType<typeof clues>>): boolean[] {
  const lines = Array.from({ length: 1 << SIDE }, (_, bits) =>
    Array.from({ length: SIDE }, (_, at) => (bits & (1 << at)) > 0),
  )
  const options = rows.map((clue) => lines.filter((line) => `${blocksOf(line)}` === `${clue}`))
  const search = (picture: boolean[][]): boolean[][] | undefined => {
    if (picture.length === SIDE) {
      const fits = columns.every(
        (clue, at) => `${blocksOf(picture.map((row) => row[at]!))}` === `${clue}`,
      )
      return fits ? picture : undefined
    }
    for (const row of options[picture.length]!) {
      const found = search([...picture, row])
      if (found) return found
    }
    return undefined
  }
  return search([])!.flat()
}

test('painting a crossed square explains how to clear the mark without a penalty', async ({
  page,
}) => {
  await openNonogram(page)
  const at = solve(await clues(page)).indexOf(true)
  const square = cell(page, at)
  await square.click({ button: 'right' })
  await expect(square).toHaveAccessibleName(/crossed out by you/)
  await square.click()
  await expect(status(page)).toHaveText('Cross it out again to remove your mark.')
  await square.press('x')
  await expect(status(page)).toHaveText(/to paint$/)
  await square.press('Enter')
  await expect(square).toHaveAccessibleName(/painted$/)
  await expect(status(page)).not.toContainText('mistake')
})

test('cross and paint inputs stay in order even before the worker can reply', async ({ page }) => {
  await openNonogram(page)
  const square = cell(page, solve(await clues(page)).indexOf(true))
  const markAndPaint = () =>
    square.evaluate((el) => {
      // X, then the click Enter would send, both in the same task.
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }))
      ;(el as HTMLButtonElement).click()
    })
  await square.focus()
  await markAndPaint()
  await expect(square).toHaveAccessibleName(/crossed out by you/)
  await expect(status(page)).toHaveText('Cross it out again to remove your mark.')
  await markAndPaint()
  await expect(square).toHaveAccessibleName(/painted$/)
  await expect(status(page)).toHaveText(/to paint$/)
})

test('a picture can be painted by touch or mouse', async ({ page }) => {
  await openNonogram(page)
  const picture = solve(await clues(page))
  for (const [at, ink] of picture.entries()) if (ink) await cell(page, at).click()
  await expect(status(page)).toHaveText('Painted!')
  await expect(stock(page, 'plates')).not.toHaveText('0')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Darkroom #2' })).toBeVisible()
})

test('a picture can be painted with the keyboard', async ({ page }) => {
  await openNonogram(page)
  const picture = solve(await clues(page))
  await cell(page, 0).focus()
  for (const [at, ink] of picture.entries()) {
    if (at > 0) await page.keyboard.press(at % SIDE === 0 ? 'ArrowDown' : 'ArrowRight')
    if (at % SIDE === 0) await page.keyboard.press('Home')
    await page.keyboard.press(ink ? 'Enter' : 'x')
  }
  await expect(status(page)).toHaveText('Painted!')
})

test('the board stays where it is when another picture comes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openNonogram(page, { nonogramCrosses: 1, nonogramSizes: 2 })
  for (const size of ['5 × 5', '8 × 8', '10 × 10']) {
    await page.getByRole('group', { name: 'Picture size' }).getByText(size).click()
    const places = new Set<string>()
    for (let picture = 0; picture < 12; picture++) {
      await still(page)
      const { x, y, width } = (await cell(page, 0).boundingBox())!
      places.add([x, y, width].map(Math.round).join(' '))
      await page.getByRole('button', { name: 'New picture' }).click()
    }
    expect([...places], size).toHaveLength(1)
  }
})

test('three wrong squares end a picture', async ({ page }) => {
  await openNonogram(page)
  // Small pictures may have fewer than three empty squares.
  let picture = solve(await clues(page))
  while (picture.filter((ink) => !ink).length < 3) {
    await page.keyboard.press('n')
    picture = solve(await clues(page))
  }
  const wrong = picture.flatMap((ink, at) => (ink ? [] : [at])).slice(0, 3)
  for (const at of wrong) {
    await cell(page, at).click()
    await expect(cell(page, at)).toHaveAccessibleName(/painted by mistake/)
  }
  await expect(status(page)).toHaveText(/^Too many mistakes/)
})

test('a memory stays for good', async ({ page }) => {
  await openNonogram(page, {}, 1e14)
  const odds = page.locator('[data-set="odds"]')
  await odds.getByRole('button', { name: /Next memory of Odds and ends/ }).click()
  await expect(odds.getByText('Coming back')).toBeVisible()
  await page.getByRole('button', { name: 'Paint the memory' }).click()
  await expect(page.getByRole('button', { name: 'A memory' })).toBeVisible()
  const picture = solve(await clues(page))
  for (const [at, ink] of picture.entries()) if (ink) await cell(page, at).click()
  await expect(odds.getByRole('img', { name: 'Heart' })).toBeVisible()
  await expect(odds.getByText('×1.25 → ×1.5 for boards by hand')).toBeVisible()
})

test('a roller paints a whole line', async ({ page }) => {
  await openNonogram(page, {
    nonogramCrosses: 1,
    nonogramSizes: 1,
    nonogramLines: 1,
    nonogramRunning: 1,
    nonogramRoller: 1,
  })
  await page.keyboard.press('r')
  await page
    .getByRole('button', { name: /^Roll over Row/ })
    .first()
    .click()
  await calm(page)
  expect((await board(page)).filter((name) => /painted/.test(name))).not.toEqual([])
  await expect(page.getByRole('radio', { name: 'Roller (0)' })).toBeDisabled()
})
