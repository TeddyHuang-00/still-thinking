import { expect, type Locator, type Page } from '@playwright/test'
import { busyGame, go, loadSave, looks, open, still, test, upgrade } from './helpers'

/** Tools that bring something new to a page, and what that is. */
const tools: [game: string, tool: string, brings: (page: Page) => Locator][] = [
  ['Minesweeper', 'minesPlots', (page) => page.getByRole('group', { name: 'Board size' })],
  ['2048', 'mergeUndo', (page) => page.getByRole('main').getByRole('button', { name: /^Undo/ })],
  ['Snake', 'snakeSpeed', (page) => page.getByRole('group', { name: 'Speed' })],
  ['Sudoku', 'sudokuGrids', (page) => page.getByRole('group', { name: 'Grid size' })],
  ['Sudoku', 'sudokuGrades', (page) => page.getByRole('group', { name: 'Grade' })],
  ['Pipes', 'pipesWorks', (page) => page.getByRole('group', { name: 'Board size' })],
  ['Nonogram', 'nonogramSizes', (page) => page.getByRole('group', { name: 'Picture size' })],
  ['Arrows', 'arrowsSizes', (page) => page.getByRole('group', { name: 'Board size' })],
]

const PLACES = /\b(above|below|on the left|on the right|on this page)\b/g

/** Compares what a note says with what the page looks like. */
async function check(page: Page, note: Locator, thing: Locator, about: string) {
  await still(page)
  const said = (await note.textContent())!.match(PLACES) ?? []
  expect(said, about).toHaveLength(1)
  const [here, there] = [(await note.boundingBox())!, (await thing.boundingBox())!]
  const really = {
    above: there.y + there.height <= here.y,
    below: there.y >= here.y + here.height,
    'on the left': there.x + there.width <= here.x,
    'on the right': there.x >= here.x + here.width,
  }
  const where = Object.entries(really).flatMap(([place, is]) => (is ? [place] : []))
  expect(where, about).toContain(said[0])
}

for (const look of looks) {
  test(`notes say where things really are, ${look}`, async ({ page }) => {
    await open(page, `/?theme=${look}`)
    const stock = { ore: 1e30, alloy: 1e30, hours: 1e30, charge: 1e30 }
    const more = { insight: 1e30, flow: 1e30, plates: 1e30, signals: 1e30 }
    const owned = {
      snakeSpeed: 1,
      sudokuMarks: 1,
      sudokuLast: 1,
      sudokuGrids: 1,
      studyLines: 1,
      pipesTurn: 1,
      pipesSnug: 1,
      nonogramCrosses: 1,
      arrowsTrace: 1,
    }
    await loadSave(page, busyGame({ stock: { ...stock, ...more }, owned }))
    for (const [game, tool, brings] of tools) {
      await page.setViewportSize({ width: 1440, height: 900 })
      await go(page, game)
      const more = page.getByRole('main').getByRole('button', { name: /^Show \d+ more\b/ })
      if ((await upgrade(page, tool).count()) === 0) await more.click()
      await upgrade(page, tool).first().click()
      const note = page.locator(`[data-tip="${tool}"] p`)
      const thing = brings(page).first()
      await expect(note).toBeVisible()
      if (tool === 'sudokuGrades') {
        await expect(note, 'not yet').toContainText('on this page')
        await page
          .getByRole('group', { name: 'Grid size' })
          .locator('label', { hasText: '9 × 9' })
          .click()
      }
      await expect(thing).toBeVisible()
      for (const width of [1440, 1000, 768, 390]) {
        await page.setViewportSize({ width, height: 900 })
        await check(page, note, thing, `${tool}, ${width} wide`)
      }
      await page.getByRole('button', { name: 'Got it' }).click()
    }
  })
}

test('tools that are in use say it as well, and so do the cards', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame())
  await page
    .getByRole('list', { name: 'In use' })
    .getByRole('button', { name: 'Larger boards' })
    .click()
  const size = page.getByRole('group', { name: 'Board size' })
  const note = page.getByRole('status').filter({ hasText: 'Larger boards' })
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await check(page, note, size, `${width} wide`)
  }
  // Whatever is behind a window is neither above nor below.
  await page.getByRole('button', { name: 'How to play' }).click()
  const card = page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Larger boards' })
  await expect(card).toContainText('Pick the size on this page.')
})
