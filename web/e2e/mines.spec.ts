import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  board,
  busyGame,
  calm,
  cell,
  loadSave,
  open,
  pass,
  reload,
  still,
  test,
} from './helpers'

test('Russian layout shortcuts work on a square and respect repeat, dialog and modifier guards', async ({
  page,
}) => {
  await open(page, '/ru/')
  const first = cell(page, 0)
  await first.focus()
  const press = (key: string, code: string, extra: KeyboardEventInit = {}) =>
    first.dispatchEvent('keydown', { key, code, ...extra })
  await press('а', 'KeyF', { ctrlKey: true })
  await press('а', 'KeyF', { isComposing: true })
  await calm(page)
  await expect(first).toHaveAccessibleName(/закрыто/)
  await press('а', 'KeyF')
  await expect(first).toHaveAccessibleName(/флажок/)
  await press('А', 'KeyF', { shiftKey: true })
  await expect(first).toHaveAccessibleName(/закрыто/)
  await press('т', 'KeyN', { repeat: true })
  await calm(page)
  await expect(page.getByRole('heading', { name: /Карьер №1/ })).toBeVisible()
  await first.press('Enter')
  await expect(first).toHaveAccessibleName(/пусто/)
  await press('?', 'Digit7', { shiftKey: true })
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.dispatchEvent('keydown', { key: 'т', code: 'KeyN' })
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  const cancel = page.getByRole('button', { name: 'Продолжить' })
  await expect(cancel).toHaveCount(0)
  await press('т', 'KeyN')
  await expect(cancel).toBeFocused()
  await cancel.click()
  await expect(first).toHaveAccessibleName(/пусто/)
})

test('holding N starts only one board', async ({ page }) => {
  await open(page)
  await page.keyboard.down('n')
  await calm(page)
  const before = await page.getByRole('heading', { name: /Quarry #/ }).textContent()
  await page.keyboard.down('n')
  await page.keyboard.up('n')
  await calm(page)
  await expect(page.getByRole('heading', { name: /Quarry #/ })).toHaveText(before!)
})

test('the first dig is protected even before the engine replies', async ({ page }) => {
  await open(page)
  await cell(page, 27).evaluate((square: HTMLElement) => {
    square.click()
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true }))
  })
  await calm(page)
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeVisible()
  await page.getByRole('button', { name: 'Keep playing' }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #1' })).toBeVisible()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
})

test('a refused dig does not leave an empty board waiting for confirmation', async ({ page }) => {
  await open(page)
  // A stale target from a larger board has no square on the new one.
  await cell(page, 0).evaluate((square: HTMLElement) => {
    square.dataset.cell = '128'
    square.click()
    square.dataset.cell = '0'
  })
  await calm(page)
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Quarry #2' })).toBeVisible()
})

test('flags do not advance the count of safe squares', async ({ page }) => {
  await open(page, '/', { save: almostSolved() })
  await expect(page.getByText('1 safe left · Flags 0/10')).toBeVisible()
  for (const at of [0, 2, 4, 6, 9, 16, 20, 32, 34, 63]) {
    await cell(page, at).click({ button: 'right' })
  }
  await expect(page.getByText('1 safe left · Flags 10/10')).toBeVisible()
  await cell(page, 48).click({ button: 'right' })
  await expect(page.getByText(/Too many flags/)).toBeVisible()
  await cell(page, 63).click({ button: 'right' })
  await cell(page, 63).click()
  await expect(page.getByText('Solved!')).toBeVisible()
})

test('a regular tool stays selected between boards', async ({ page }) => {
  await open(page)
  const flag = page.getByRole('radio', { name: 'Flag' })
  await page.locator('label', { has: flag }).click()
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Quarry #2' })).toBeVisible()
  await expect(flag).toBeChecked()
})

test('a reload restores the exact board', async ({ page }) => {
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await page.locator('[aria-label$="covered"]').first().click({ button: 'right' })
  await expect(page.getByText(/safe left · Flags 1\/10$/)).toBeVisible()

  const before = await board(page)
  await reload(page)
  await expect(page.locator('[data-cell]')).toHaveCount(64)
  expect(await board(page)).toEqual(before)
})

test('can be played with only a keyboard', async ({ page }) => {
  await open(page)
  // As far as a player has to go until the board is reached.
  const reached = () => cell(page, 0).evaluate((element) => element === document.activeElement)
  for (let presses = 0; presses < 12 && !(await reached()); presses++) {
    await page.keyboard.press('Tab')
  }
  await expect(cell(page, 0)).toBeFocused()

  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await expect(cell(page, 9)).toBeFocused()
  await page.keyboard.press('f')
  await expect(cell(page, 9)).toHaveAccessibleName('Row 2, column 2, flagged')
  await page.keyboard.press('f')
  await page.keyboard.press('Enter')
  await expect(cell(page, 9)).toHaveAccessibleName('Row 2, column 2, clear')

  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowLeft')
  await expect(cell(page, 8)).toBeFocused()

  await page.keyboard.press('n')
  await expect(page.getByRole('button', { name: 'Keep playing' })).toBeFocused()
  await page.getByRole('button', { name: 'Discard it' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Quarry #2' })).toBeVisible()
})

test('solving a board stamps and counts it', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(page.getByText('3 solved')).toBeVisible()
  await cell(page, 63).click()
  await expect(page.getByText('Solved', { exact: true })).toBeVisible()
  await expect(page.getByText('4 solved')).toBeVisible()
  await expect(cell(page, 0)).toHaveAccessibleName(/flagged/)
})

test('digging a mine shows where the others were', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await cell(page, 63).click({ button: 'right' })
  await cell(page, 0).click()
  await expect(page.getByText('That was a mine.')).toBeVisible()
  await expect(cell(page, 0)).toHaveAccessibleName(/the mine you dug/)
  await expect(cell(page, 2)).toHaveAccessibleName(/, mine/)
  await expect(cell(page, 63)).toHaveAccessibleName(/flagged by mistake/)
  // Nothing is lost by starting again now, so it doesn't ask.
  await page.getByRole('button', { name: 'New board' }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #6' })).toBeVisible()
})

/** A board that has only just begun, and the choice of the next one. */
async function begun(page: Page, owned: Record<string, number> = {}) {
  await open(page)
  await expect(page.getByRole('group', { name: 'Board size' }), 'not for beginners').toBeHidden()
  // Without the tools that might finish the board at once.
  await loadSave(page, busyGame({ owned: { minesSweep: 0, minesHelper: 0, ...owned } }))
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Next board/ }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()
  return page.getByRole('group', { name: 'Board size' })
}

test('another size waits for the next board, or for a second tap', async ({ page }) => {
  const size = await begun(page)
  const cells = page.locator('[data-cell]')
  await expect(cells).toHaveCount(130)
  await size.getByText('Large').click()
  await expect(size).toContainText('Next: Large')
  await expect(size.getByRole('radio', { name: 'Now? Large' })).toBeChecked()
  await calm(page)
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()
  await expect(cells).toHaveCount(130)

  // Whoever changes their mind takes it back, and nothing happens to the board.
  await size.getByText('Medium').click()
  await expect(size).not.toContainText('Next')
  await expect(size.getByRole('radio', { name: 'Medium' })).toBeChecked()
  await size.getByText('Medium').click()
  await calm(page)
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()

  await size.getByText('Large').click()
  await size.getByText('Now?').and(page.locator(':visible')).click()
  await expect(page.getByRole('heading', { name: 'Quarry #4' })).toBeVisible()
  await expect(cells).toHaveCount(216)
  await expect(size).not.toContainText('Next')
})

test('the keyboard only chooses, until it is told twice', async ({ page }) => {
  const size = await begun(page)
  await size.getByRole('radio', { name: 'Medium' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(size.getByRole('radio', { name: 'Now? Large' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(size.getByRole('radio', { name: 'Medium' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await calm(page)
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()
  await expect(size.getByRole('radio', { name: 'Now? Large' })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'Quarry #4' })).toBeVisible()
})

test('whoever changes their mind quickly keeps the board', async ({ page }) => {
  const size = await begun(page)
  await size.getByText('Large').click()
  await expect(size.getByRole('radio', { name: 'Now? Large' })).toBeChecked()
  // There and back before the engine can say anything.
  await size.evaluate((size) => {
    const option = (value: string) => size.querySelector<HTMLElement>(`[value="${value}"]`)!
    option('medium').click()
    option('large').click()
  })
  await calm(page)
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()
  await expect(size.getByRole('radio', { name: 'Now? Large' })).toBeChecked()
})

test('agents play what the player plays', async ({ page }) => {
  const size = await begun(page)
  await expect(page.getByText('Playing what you play')).toBeVisible()
  const rate = () => page.locator('[data-stock="ore"] + small').textContent()
  const before = await rate()
  await size.getByText('Small').click()
  await expect.poll(rate).not.toBe(before)
  await size.getByText('Medium').click()
  await expect.poll(rate).toBe(before)
})

test('the player picks how many mines there are', async ({ page }) => {
  await open(page)
  const choice = page.getByRole('group', { name: 'Mines' })
  await expect(choice, 'not before it is bought').toHaveCount(0)
  // Without the tools that might finish the board at once.
  await loadSave(page, busyGame({ owned: { minesDensity: 1, minesSweep: 0, minesHelper: 0 } }))
  const mines = async () => {
    const label = await page.getByText(/safe left · Flags/).textContent()
    return Number(label!.split('/').at(-1))
  }
  await choice.getByText('Many ×').click()
  await expect.poll(mines).toBe(28)
  // The next board has just as many, unless the player changes that.
  await page.keyboard.press('n')
  await page.getByRole('button', { name: 'Discard it' }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #4' })).toBeVisible()
  await expect.poll(mines).toBe(28)
  await choice.getByText('Few ×').click()
  await calm(page)
  await expect.poll(mines).toBe(28)
  await choice.getByRole('radio', { name: /^Now\? Few/ }).click({ force: true })
  await expect.poll(mines).toBe(14)
  await expect(choice.getByRole('radio', { name: /^Few/ })).toBeChecked()
})

test('dynamite clears nine squares, mines and all', async ({ page }) => {
  await open(page)
  // Without the tools that would finish the board right after the blast.
  const without = { minesOpening: 0, minesSweep: 0, minesHelper: 0 }
  await loadSave(page, busyGame({ owned: { minesVeins: 5, minesBlast: 1, ...without } }))
  await page.getByRole('button', { name: /^Next board/ }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #3' })).toBeVisible()
  const blast = page.getByRole('radio', { name: 'Blast (1)' })
  const clears = async (center: number) => {
    for (const index of [-11, -10, -9, -1, 0, 1, 9, 10, 11].map((step) => center + step)) {
      await expect(cell(page, index)).not.toHaveAccessibleName(/covered/)
    }
  }
  await page.keyboard.press('b')
  await expect(blast).toBeChecked()
  await page.keyboard.press('n')
  await expect(page.getByRole('heading', { name: 'Quarry #4' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Dig' })).toBeChecked()
  await page.keyboard.press('b')
  await cell(page, 55).click()
  await clears(55)
  await expect(blast, 'a first dig needs no dynamite').not.toBeChecked()

  await page.keyboard.press('b')
  await expect(blast).toBeChecked()
  const names = await board(page)
  const inner = (index: number) => index > 10 && index < 119 && index % 10 > 0 && index % 10 < 9
  const target = names.findIndex((name, index) => inner(index) && name.endsWith('covered'))
  expect(target).toBeGreaterThan(0)
  await cell(page, target).click()
  await clears(target)
  await expect(page.getByRole('radio', { name: 'Dig' })).toBeChecked()
  // Its place stays, and there is nothing to pick up.
  const none = page.getByRole('radio', { name: 'Blast (0)' })
  await expect(none).toBeDisabled()
  await page.keyboard.press('b')
  await calm(page)
  await expect(none).not.toBeChecked()
  await expect(page.getByRole('radio', { name: 'Dig' })).toBeChecked()
  await expect(page.locator('[aria-label$="covered crystal"]').first()).toBeVisible()
})

test('the largest board lies on its side where the page is wide', async ({ page }) => {
  await open(page)
  await loadSave(page, busyGame({ owned: { minesOpening: 0, minesPlots: 4 } }))
  const sizes = page.getByRole('group', { name: 'Board size' })
  await sizes.getByText('Expert').click()
  await expect(page.locator('[data-cell]')).toHaveCount(480)
  const lines = () => page.getByRole('row').count()
  await page.setViewportSize({ width: 1600, height: 900 })
  await expect.poll(lines).toBe(16)
  // Arrows follow what is shown, wherever that is on the board.
  await cell(page, 0).focus()
  await page.keyboard.press('ArrowRight')
  await expect(cell(page, 16)).toBeFocused()
  await expect(cell(page, 16)).toHaveAccessibleName('Row 1, column 2, covered')
  await page.setViewportSize({ width: 500, height: 900 })
  await expect.poll(lines).toBe(30)
})

test('what opens by itself spreads in a wave that never blocks the board', async ({ page }) => {
  await open(page)
  const owned = { minesOpening: 2, minesSweep: 0, minesHelper: 0 }
  await loadSave(page, busyGame({ owned }))
  // Slow enough to look at while it lasts.
  const slow = await page.addStyleTag({
    content: '.wave { animation-duration: 60s !important }',
  })
  await page.getByRole('button', { name: /^Next board/ }).click()
  await expect(page.locator('.wave')).toHaveCount(1)
  expect(await page.locator('.wave > span').count()).toBeGreaterThan(9)
  const covered = page.locator('[aria-label$="covered"]').first()
  const square = cell(page, Number(await covered.getAttribute('data-cell')))
  await square.click({ button: 'right' })
  await expect(square).toHaveAccessibleName(/flagged/)
  await slow.evaluate((style) => style.parentNode!.removeChild(style))
  await expect(page.locator('.wave')).toHaveCount(0)
})

test('nothing beside the board moves while the copilot rushes through boards', async ({ page }) => {
  await open(page)
  const owned = { minesHelper: 4, minesLogic: 3, minesNext: 1 }
  await loadSave(page, busyGame({ helping: true, owned }))
  const number = async () =>
    Number((await page.getByRole('heading', { name: /#\d+/ }).innerText()).match(/#(\d+)/)![1])
  const size = page.getByRole('group', { name: 'Board size' })
  await expect(size).toBeVisible()
  /** Lets the copilot finish so many boards. */
  const rush = async (boards: number, look = async () => {}) => {
    for (const start = await number(); (await number()) < start + boards; await look())
      await pass(page, 0.5)
  }
  // Two boards for every line to find out how much room it needs.
  await rush(2)
  await still(page)
  const places = new Set<number>()
  await rush(4, async () => {
    const { y } = (await size.boundingBox())!
    places.add(Math.round(y + (await page.evaluate(() => scrollY))))
  })
  expect([...places]).toHaveLength(1)
})
