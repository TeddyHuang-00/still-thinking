import { expect, type Page } from '@playwright/test'
import {
  calm,
  cell,
  faults,
  go,
  lateGames,
  loadSave,
  open,
  passUntil,
  still,
  test,
} from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const crew = (page: Page) => page.getByRole('region', { name: 'At work' })
const colour = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'Colour of the next cell' }).getByRole('radio', { name })

const WIDTH = 18
/** Squares by row and column of the part where cells may be placed. */
const at = (row: number, column: number) => (row + 3) * WIDTH + column + 3

/** Opens an empty field, on which five cells may be placed. */
async function openField(page: Page, desk: object = {}, path?: string) {
  await open(page, path)
  const nothing = '.'.repeat(WIDTH * WIDTH)
  const life = {
    best: 0,
    fields: 0,
    seeds: nothing,
    origin: nothing,
    run: null,
    crew: Array(8).fill(0),
  }
  await loadSave(page, lateGames({ life: { ...life, ...desk } }))
  await go(page, 'Life')
  await expect(status(page)).toBeVisible()
}

const alive = (page: Page) => page.getByRole('gridcell', { name: /a cell of/ })

test('whoever is alive in the end goes to work', async ({ page }) => {
  await openField(page)
  await expect(status(page)).toHaveText('Nothing lives here unless you put it there.')
  await expect(button(page, 'Let them live')).toBeDisabled()
  await expect(crew(page)).toContainText('Nobody yet.')
  // Four in a square have three neighbours each, and stay as they are.
  await cell(page, at(6, 6)).click()
  await cell(page, at(6, 7)).click()
  await colour(page, 'Hanoi').click()
  await cell(page, at(7, 6)).click()
  await cell(page, at(7, 7)).click()
  await expect(status(page)).toHaveText('1 more cell to place')
  await expect(cell(page, at(7, 7))).toHaveAccessibleName('Row 8, column 8, a cell of Hanoi')
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  const mines = crew(page).getByRole('listitem').filter({ hasText: 'Minesweeper' })
  await expect(mines).toContainText('2 cells')
  await expect(mines).toContainText('+4%')
  await expect(crew(page).getByRole('listitem')).toHaveCount(2)
  await expect(crew(page)).toContainText('Most that ever lived: 4')
})

test('new cells look like most of their neighbours', async ({ page }) => {
  await openField(page)
  await cell(page, at(6, 5)).click()
  await cell(page, at(6, 6)).click()
  await colour(page, 'Hanoi').click()
  await cell(page, at(6, 7)).click()
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('3 alive after 100 steps'))
  // Hanoi was outnumbered in the first step.
  await expect(crew(page).getByRole('listitem')).toHaveCount(1)
  await expect(crew(page).getByRole('listitem')).toContainText('Minesweeper')
  await expect(crew(page).getByRole('listitem')).toContainText('+6%')
})

test('there are only so many cells', async ({ page }) => {
  await openField(page)
  for (let column = 0; column < 5; column++) await cell(page, at(0, column)).click()
  await expect(status(page)).toHaveText('All of them placed. Let them live!')
  await cell(page, at(0, 5)).click()
  await expect(alive(page)).toHaveCount(5)
  // Another colour is fine, and the same one again takes the cell away.
  await colour(page, 'Snake').click()
  await cell(page, at(0, 4)).click()
  await expect(cell(page, at(0, 4))).toHaveAccessibleName('Row 1, column 5, a cell of Snake')
  await cell(page, at(0, 4)).click()
  await expect(alive(page)).toHaveCount(4)
  await button(page, 'Clear').click()
  await expect(alive(page)).toHaveCount(0)
})

test('the field is seen as a whole while they live', async ({ page }) => {
  await openField(page)
  const width = async () => {
    await still(page)
    return (await cell(page, at(6, 6)).boundingBox())!.width
  }
  await cell(page, at(6, 6)).click()
  await cell(page, at(6, 7)).click()
  const near = await width()
  await button(page, 'Let them live').click()
  await expect(status(page)).toHaveText('Step 0 of 100, 2 alive')
  expect(near / (await width())).toBeCloseTo(1.5, 1)
  // Anywhere on the field leads back to what was placed there.
  await cell(page, 0).click()
  await expect(alive(page)).toHaveCount(2)
  expect(await width()).toBeCloseTo(near, 1)
})

test('fewer survivors have to be hired by hand', async ({ page }) => {
  await openField(page, { best: 20, crew: [0, 0, 0, 9, 0, 0, 0, 0] })
  for (const [row, column] of [
    [6, 6],
    [6, 7],
    [7, 6],
    [7, 7],
  ] as const) {
    await cell(page, at(row, column)).click()
  }
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await expect(crew(page).getByRole('listitem')).toContainText('Snake')
  await button(page, 'Hire these instead').click()
  await expect(crew(page).getByRole('listitem')).toContainText('Minesweeper')
  await expect(button(page, 'Hire these instead')).toBeDisabled()
  await expect(crew(page)).toContainText('Most that ever lived: 20')
})

test('a gardener finds better fields by itself', async ({ page }) => {
  await openField(page)
  await page.getByRole('switch', { name: 'Gardener' }).click()
  await passUntil(page, crew(page).getByRole('listitem'))
  await passUntil(page, page.getByRole('heading', { name: 'Greenhouse #5' }))
})

test('everything works with keys', async ({ page }) => {
  await openField(page)
  await page.keyboard.press('3')
  await expect(colour(page, 'Hanoi')).toBeChecked()
  await cell(page, 9 * WIDTH + 9).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect(alive(page)).toHaveCount(3)
  await page.keyboard.press('s')
  await expect(status(page)).toHaveText('Step 0 of 100, 3 alive')
  await page.keyboard.press('s')
  await expect(status(page)).toHaveText('2 more cells to place')
})

test('cells can be typed', async ({ page }) => {
  await openField(page, {}, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('plant f6 g6 hanoi')
  await expect(cell(page, at(5, 5))).toHaveAccessibleName('Row 6, column 6, a cell of Hanoi')
  await type('plant f7 g7')
  await expect(alive(page)).toHaveCount(4)
  await type('grow')
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await type('stop')
  await type('weed')
  await expect(alive(page)).toHaveCount(0)
  await type('replant')
  await expect(alive(page)).toHaveCount(4)
  await type('gardener on')
  await expect(page.getByRole('switch', { name: 'Gardener' })).toBeChecked()
})

test('everybody can grow something', async ({ page }) => {
  await openField(page)
  await cell(page, at(6, 6)).click()
  expect(await faults(page)).toEqual([])
})
