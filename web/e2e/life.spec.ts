import { expect, type Page } from '@playwright/test'
import {
  calm,
  cell,
  faults,
  go,
  lateGames,
  loadSave,
  open,
  pass,
  passUntil,
  still,
  test,
  upgrade,
} from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const crew = (page: Page) => page.getByRole('region', { name: 'At work' })
const colour = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'Colour of the next cell' }).getByRole('radio', { name })

const WIDTH = 18
/** Squares by row and column of the part where cells may be placed. */
const at = (row: number, column: number) => (row + 3) * WIDTH + column + 3

/** Nothing has been bought for it yet. */
const bare = { lifeSight: 0, lifeMemory: 0, lifePace: 0, lifeHelper: 0 }

/** Opens an empty field, on which five cells may be placed. */
async function openField(
  page: Page,
  desk: object = {},
  tools: Record<string, number> = {},
  path?: string,
) {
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
  await loadSave(page, lateGames({ life: { ...life, ...desk } }, { ...bare, ...tools }))
  await go(page, 'Life')
  await expect(status(page)).toBeVisible()
}

const alive = (page: Page) => page.getByRole('gridcell', { name: /a cell of/ })

/** Four in a square, which stay as they are. */
async function placeSquare(page: Page) {
  for (const [row, column] of [
    [6, 6],
    [6, 7],
    [7, 6],
    [7, 7],
  ] as const) {
    await cell(page, at(row, column)).click()
  }
}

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
  await expect(status(page)).toHaveText('Start now or add 1 more cell.')
  await expect(cell(page, at(7, 7))).toHaveAccessibleName('Row 8, column 8, a cell of Hanoi')
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await expect(button(page, 'On the job!')).toBeDisabled()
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
  await placeSquare(page)
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await expect(crew(page).getByRole('listitem')).toContainText('Snake')
  await button(page, 'Hire these instead').click()
  await expect(crew(page).getByRole('listitem')).toContainText('Minesweeper')
  await expect(button(page, 'On the job!')).toBeDisabled()
  await expect(crew(page)).toContainText('Most that ever lived: 20')
})

test('the crew at work can be planted again once that is paid for', async ({ page }) => {
  await openField(page, {}, { lifeSight: 1 })
  await placeSquare(page)
  await button(page, 'Let them live').click()
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await button(page, 'Back to the start').click()
  await button(page, 'Clear').click()
  await expect(alive(page)).toHaveCount(0)
  await expect(button(page, 'Current crew')).toHaveCount(0)
  await upgrade(page, 'lifeMemory').click()
  await button(page, 'Current crew').click()
  await expect(alive(page)).toHaveCount(4)
})

test('dots show who will be alive', async ({ page }) => {
  await openField(page)
  // Three in a row turn, so that their middle stays and its neighbours change.
  for (const column of [6, 7, 8]) await cell(page, at(6, column)).click()
  const dots = page.locator('[data-cell].later')
  await expect(dots).toHaveCount(0)
  await upgrade(page, 'lifeSight').click()
  await expect(dots).toHaveCount(3)
  for (const row of [5, 6, 7]) await expect(cell(page, at(row, 7))).toHaveClass(/later/)
})

test('nothing grows by itself before there is a gardener', async ({ page }) => {
  await openField(page, { alone: true })
  await expect(page.getByRole('switch')).toHaveCount(0)
  // A gardener would have begun after two minutes.
  await pass(page, 150)
  await expect(alive(page)).toHaveCount(0)
})

test('a gardener finds better fields by itself', async ({ page }) => {
  await openField(page, {}, { lifeSight: 1, lifeMemory: 1, lifeHelper: 1 })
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
  await expect(status(page)).toHaveText('Start now or add 2 more cells.')
})

test('cells can be typed', async ({ page }) => {
  const tools = { lifeSight: 1, lifeMemory: 1, lifeHelper: 1 }
  await openField(page, {}, tools, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('plant a1:f1')
  await expect(page.getByRole('log')).toContainText('You can plant up to 5 cells. Nothing changed.')
  await expect(alive(page)).toHaveCount(0)
  await type('plant f6 g6 hanoi')
  await expect(cell(page, at(5, 5))).toHaveAccessibleName('Row 6, column 6, a cell of Hanoi')
  await type('plant f7 g7')
  await expect(alive(page)).toHaveCount(4)
  await type('grow')
  await passUntil(page, page.getByText('4 alive after 100 steps'))
  await type('plant f6')
  await expect(page.getByRole('log')).toContainText('Use stop')
  await expect(status(page)).toHaveText('4 alive after 100 steps')
  await type('stop')
  await type('weed')
  await expect(alive(page)).toHaveCount(0)
  await type('plant f6')
  await type('grow')
  await passUntil(page, page.getByText('Nobody made it.'))
  await expect(button(page, 'No survivors')).toBeDisabled()
  await type('hire')
  await expect(page.getByRole('log')).toContainText('Nobody made it.')
  await expect(crew(page).getByRole('listitem')).toHaveCount(2)
  await type('replant')
  await expect(alive(page)).toHaveCount(4)
  await type('gardener on')
  await expect(page.getByRole('switch', { name: 'Gardener' })).toBeChecked()
})

test('a single plant command can move a seed on a full field', async ({ page }) => {
  await openField(page, {}, {}, '/?theme=terminal')
  const prompt = page.getByRole('textbox', { name: 'Command line' })
  for (const line of ['plant a1:e1', 'plant f1 a1']) {
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
    await expect(alive(page)).toHaveCount(5)
  }
  await expect(cell(page, at(0, 5))).toHaveAccessibleName(/a cell of/)
  await expect(cell(page, at(0, 0))).toHaveAccessibleName(/empty/)
})

test('everybody can grow something', async ({ page }) => {
  await openField(page)
  await cell(page, at(6, 6)).click()
  expect(await faults(page)).toEqual([])
})
