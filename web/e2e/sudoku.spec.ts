import { expect, type Page } from '@playwright/test'
import { board, busyGame, cell, go, loadSave, open, stock, test, upgrade } from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const pad = (page: Page, digit: number) =>
  page.getByRole('group', { name: 'Digits' }).getByRole('button', { name: `${digit},` })

/** An untouched grid of 4 by 4. */
async function openSudoku(page: Page, owned: Record<string, number> = {}, insight = 0) {
  await open(page)
  const stock = { ore: 1e9, alloy: 1e9, hours: 1e9, charge: 1e9, insight }
  await loadSave(page, busyGame({ stock, owned: { sudokuCrew: 0, ...owned } }))
  await go(page, 'Sudoku')
  await expect(page.getByRole('grid', { name: 'Sudoku grid, 4 by 4' })).toBeVisible()
}

/** The digits on the page, or 0. */
const digits = async (page: Page) =>
  (await board(page)).map((name) => Number(/column \d, (\d)/.exec(name)?.[1] ?? 0))

/** What may go into a cell of a grid of 4 by 4. */
function options(grid: number[], at: number): number[] {
  const [row, column] = [Math.floor(at / 4), at % 4]
  const box = (row: number, column: number) => 2 * Math.floor(row / 2) + Math.floor(column / 2)
  return [1, 2, 3, 4].filter((digit) =>
    grid.every((other, index) => {
      const [y, x] = [Math.floor(index / 4), index % 4]
      const near = y === row || x === column || box(y, x) === box(row, column)
      return !near || other !== digit
    }),
  )
}

function solve(grid: number[]): number[] | undefined {
  const at = grid.indexOf(0)
  if (at < 0) return grid
  for (const digit of options(grid, at)) {
    const solved = solve(grid.with(at, digit))
    if (solved) return solved
  }
  return undefined
}

test('a grid can be solved with the keyboard', async ({ page }) => {
  await openSudoku(page)
  const grid = await digits(page)
  await cell(page, 0).click()
  for (const [at, digit] of solve(grid)!.entries()) {
    if (at > 0) await page.keyboard.press(at % 4 === 0 ? 'ArrowDown' : 'ArrowRight')
    if (at % 4 === 0) await page.keyboard.press('Home')
    if (grid[at] === 0) await page.keyboard.press(String(digit))
  }
  await expect(status(page)).toHaveText('Solved!')
  await expect(stock(page, 'insight')).not.toHaveText('0')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Library #2' })).toBeVisible()
})

test('a grid can be solved by touch or mouse', async ({ page }) => {
  await openSudoku(page)
  const grid = await digits(page)
  for (const [at, digit] of solve(grid)!.entries()) {
    if (grid[at] !== 0) continue
    await cell(page, at).click()
    await pad(page, digit).click()
  }
  await expect(status(page)).toHaveText('Solved!')
})

test('three mistakes end a grid, unless they are erased', async ({ page }) => {
  const owned = { sudokuMarks: 1, sudokuLast: 1, sudokuGrids: 1, sudokuEraser: 1 }
  await openSudoku(page, owned)
  const grid = await digits(page)
  const wrong = grid.flatMap((digit, at) =>
    digit > 0
      ? []
      : [1, 2, 3, 4].filter((d) => !options(grid, at).includes(d)).map((d) => ({ at, d })),
  )
  await expect(page.getByRole('button', { name: '1 eraser' })).toBeVisible()
  await page.getByRole('button', { name: '1 eraser' }).click()
  for (const [turn, { at, d }] of wrong.slice(0, 4).entries()) {
    await cell(page, at).click()
    await page.keyboard.press(String(d))
    await expect(cell(page, at)).toHaveAccessibleName(new RegExp(`not .*${d}`))
    if (turn === 0) {
      await expect(page.getByRole('button', { name: '0 erasers' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    }
    if (turn === 1) await expect(status(page)).toHaveText(/1 of 3 mistakes/)
  }
  await expect(status(page)).toHaveText(/^Too many mistakes/)
})

test('a new grid puts the stamp away until explicitly picked', async ({ page }) => {
  await openSudoku(page, {
    sudokuMarks: 1,
    sudokuLast: 1,
    sudokuGrids: 1,
    sudokuHouse: 1,
    sudokuHelper: 1,
    sudokuDominoes: 1,
    sudokuStamp: 1,
  })
  const stamp = page.getByRole('radio', { name: 'All (1)' })
  await page.keyboard.press('n')
  await expect(stamp).toBeEnabled()
  await page.keyboard.press('s')
  await expect(stamp).toBeChecked()
  await page.keyboard.press('n')
  await expect(page.getByRole('radio', { name: 'Write' })).toBeChecked()
  await page.keyboard.press('s')
  await page.keyboard.press('1')
  await expect(page.getByRole('radio', { name: 'All (0)' })).toBeDisabled()
})

test('pencil marks can be crossed out and brought back', async ({ page }) => {
  await openSudoku(page, { sudokuMarks: 1 })
  const names = await board(page)
  const at = names.findIndex((name) => /may be \d, \d/.test(name))
  expect(at).toBeGreaterThanOrEqual(0)
  const digit = /may be (\d)/.exec(names[at]!)![1]!
  await cell(page, at).click()
  await page.keyboard.press('x')
  await page.keyboard.press(digit)
  await expect(cell(page, at)).not.toHaveAccessibleName(names[at]!)
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await page.keyboard.press(digit)
  await expect(cell(page, at)).toHaveAccessibleName(names[at]!)
})

test('research is bought from its own tree', async ({ page }) => {
  await openSudoku(page, { sudokuMarks: 1, sudokuLast: 1 }, 2e7)
  await expect(page.getByRole('heading', { name: 'Research' })).toBeHidden()
  await upgrade(page, 'sudokuGrids').click()
  const research = page.getByRole('region', { name: 'Research' })
  await expect(research.locator('[data-upgrade]')).toHaveCount(1)
  await loadSave(
    page,
    busyGame({
      stock: { ore: 0, insight: 1e10 },
      owned: { sudokuMarks: 1, sudokuLast: 1, sudokuGrids: 1 },
    }),
  )
  await upgrade(page, 'studyLines').click()
  const done = research.getByRole('list', { name: 'Done' }).getByRole('listitem')
  await expect(done).toHaveCount(1)
  await expect(upgrade(page, 'studyPairs')).toBeVisible()
  await page.getByText('6 × 6').click()
  await expect(page.getByRole('grid', { name: 'Sudoku grid, 6 by 6' })).toBeVisible()
})
