import { expect, type Page } from '@playwright/test'
import { calm, cell, faults, go, lateGames, loadSave, open, pass, passUntil, test } from './helpers'

const status = (page: Page) => page.getByRole('status').first()
const opponent = (page: Page) => page.getByRole('region', { name: 'Opponent' })
const score = (page: Page) => page.getByRole('img', { name: /discs are yours/ })

const START = `
  ......
  ......
  ..ox..
  ..xo..
  ......
  ......`

/** Opens a board, on which it is the player's turn. */
async function openBoard(page: Page, board = START, desk: object = {}, path?: string) {
  await open(page, path)
  const discs = board.replaceAll(/\s/g, '')
  const width = Math.sqrt(discs.length)
  const reversi = { board: { discs, width, turn: 'you', latest: null, passed: false }, ...desk }
  await loadSave(page, lateGames({ reversi }))
  await go(page, 'Reversi')
  await expect(status(page)).toHaveText('Your move')
}

test('whatever is between two of your discs turns over', async ({ page }) => {
  await openBoard(page)
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, turns over 1 disc')
  await expect(cell(page, 14)).toHaveAccessibleName('Row 3, column 3, their disc')
  // Nothing would turn over there.
  await cell(page, 0).click({ force: true })
  await expect(status(page)).toHaveText('Your move')
  await cell(page, 13).click()
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, your disc')
  await expect(cell(page, 14)).toHaveAccessibleName('Row 3, column 3, your disc')
  await expect(status(page)).toHaveText('Version 1 is still thinking')
  await expect(score(page)).toHaveAccessibleName('4 discs are yours, 1 are theirs')
  await pass(page, 2)
  await expect(status(page)).toHaveText('Your move')
  await expect(score(page)).toHaveAccessibleName('3 discs are yours, 3 are theirs')
})

test('a win brings home every disc on the board', async ({ page }) => {
  const last = `
    xxxxxx
    xxxxxx
    oooooo
    xxxxxx
    xxxxxx
    xxxxo.`
  await openBoard(page, last, { won: 2, played: 2 })
  await expect(opponent(page)).toContainText('2 of 2 boards won')
  await expect(opponent(page)).toContainText('+191M')
  await cell(page, 35).click()
  await expect(status(page)).toHaveText('30 to 6. You win!')
  await expect(opponent(page)).toContainText('3 of 3 boards won')
  // 36 seconds of the version before, although 6 discs are still theirs.
  await expect(opponent(page)).toContainText('+6.89B')
  // Whoever has won a few gets a larger board.
  await page.getByRole('button', { name: 'Next board' }).click()
  await expect(page.getByRole('heading', { name: 'Arena #4' })).toBeVisible()
  await expect(page.locator('[data-cell]')).toHaveCount(64)
  // Who goes first changes from board to board.
  await expect(status(page)).toHaveText('Version 1 is still thinking')
})

test('who can’t move is left out', async ({ page }) => {
  const corners = `
    xo....
    ......
    ......
    ......
    ......
    xo....`
  await openBoard(page, corners)
  await cell(page, 2).click()
  await pass(page, 2)
  await expect(status(page)).toHaveText('Version 1 can’t move. Your move again.')
  await cell(page, 32).click()
  await expect(status(page)).toHaveText('6 to 0. You win!')
})

test('the version of today plays by itself, until somebody joins in', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('switch', { name: 'Version 2 plays' }).click()
  await expect(status(page)).toHaveText('Version 2 plays version 1. Join in any time.')
  await passUntil(page, page.getByRole('heading', { name: 'Arena #3' }))
  await expect(opponent(page)).toContainText('of 2 boards won')
  await passUntil(page, page.getByRole('gridcell', { name: /turns over/ }))
  await page
    .getByRole('gridcell', { name: /turns over/ })
    .first()
    .click()
  await expect(status(page)).not.toHaveText('Version 2 plays version 1. Join in any time.')
})

test('everything works with keys', async ({ page }) => {
  await openBoard(page, `xo.... ...... ...... ...... ...... ......`)
  await cell(page, 0).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(cell(page, 2)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(status(page)).toHaveText('3 to 0. You win!')
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Arena #2' })).toBeVisible()
})

test('a disc can be typed', async ({ page }) => {
  await openBoard(page, START, {}, '/?theme=terminal')
  const type = async (line: string) => {
    const prompt = page.getByRole('textbox', { name: 'Command line' })
    await prompt.fill(line)
    await prompt.press('Enter')
    await calm(page)
  }
  await type('put a1')
  await expect(status(page)).toHaveText('Your move')
  await type('put b3')
  await expect(cell(page, 13)).toHaveAccessibleName('Row 3, column 2, your disc')
  await type('autoplay on')
  await expect(page.getByRole('switch', { name: 'Version 2 plays' })).toBeChecked()
})

test('everybody can play Reversi', async ({ page }) => {
  await openBoard(page)
  expect(await faults(page)).toEqual([])
})
