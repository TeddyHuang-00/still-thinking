import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import { test as base, expect, type Page } from '@playwright/test'

/** A test that also fails if the page throws an error at any time. */
export const test = base.extend<{ watch: void }>({
  watch: [
    async ({ page }, use) => {
      let errors: { error: Error; at: number }[] = []
      page.on('pageerror', (error) => errors.push({ error, at: Date.now() }))
      // Browsers call it an error if a page is left while it still loads something.
      page.on('framenavigated', (frame) => {
        if (frame !== page.mainFrame()) return
        const cut = ({ error, at }: (typeof errors)[number]) =>
          /^(error loading dynamically imported module|Failed to fetch dynamically imported module|Unable to preload CSS)/.test(
            error.message,
          ) && Date.now() - at < 1000
        errors = errors.filter((one) => !cut(one))
      })
      await use()
      expect(
        errors.map(({ error }) => error),
        'errors on the page',
      ).toEqual([])
    },
    { auto: true },
  ],
})

export const cell = (page: Page, index: number) => page.locator(`[data-cell="${index}"]`)

/** What every square says to a screen reader, which covers all visible state. */
export const board = (page: Page) =>
  page.locator('[data-cell]').evaluateAll((cells) => {
    const names: string[] = []
    // Not in the order of the page, because boards may lie on their side.
    for (const cell of cells) {
      names[Number(cell.getAttribute('data-cell'))] = cell.getAttribute('aria-label')!
    }
    return names
  })

/** Players who have decided about a copy of the save aren't asked again. */
const decided = (page: Page) =>
  page.addInitScript(() => localStorage.setItem('still-thinking:file', '["0","1"]'))

/** Opens the game as somebody who has read the picture cards before. */
export async function open(page: Page, path = '/', { asksForFile = false } = {}) {
  if (!asksForFile) await decided(page)
  await page.addInitScript(() => {
    localStorage.setItem(
      'still-thinking:met',
      JSON.stringify(['mines', 'merge', 'tower', 'snake', 'sudoku', 'pipes', 'nonogram', 'arrows']),
    )
  })
  // A tab that has been here before would go on where it was.
  if (page.url().startsWith('http')) {
    await page.goto('/icon.svg')
    await page.evaluate(() => sessionStorage.clear())
  }
  await page.goto(path)
  await expect(cell(page, 0)).toBeVisible()
}

/** One of the saves that the engine is tested with. */
function sample(name = '') {
  const path = join(import.meta.dirname, `../../crates/engine/tests/saves/v6${name}.json`)
  return JSON.parse(readFileSync(path, 'utf8'))
}

/** Writes a save the way the game copies it. */
export const pack = (save: unknown) => deflateSync(JSON.stringify(save)).toString('base64url')
export const unpack = (code: string) =>
  JSON.parse(inflateSync(Buffer.from(code, 'base64url')).toString())

/** A small board, one safe dig (square 63) away from being solved. */
export function almostSolved(): string {
  const picture = (cells: number[]) =>
    Array.from({ length: 64 }, (_, index) => (cells.includes(index) ? '1' : '0')).join('')
  const mined = [0, 2, 4, 6, 9, 16, 20, 32, 34, 48]
  const safe = Array.from({ length: 63 }, (_, index) => index).filter((i) => !mined.includes(i))
  const save = sample('-new')
  const grid = { ...save.game.mines.board.grid, width: 8, height: 8 }
  Object.assign(save.game, { clock: Date.now() })
  Object.assign(save.game.mines, {
    size: 'small',
    board: {
      ...save.game.mines.board,
      grid,
      mines: 10,
      status: 'playing',
      mined: picture(mined),
      open: picture(safe),
      flagged: picture([]),
    },
    number: 5,
    solved: 3,
  })
  return pack(save)
}

export type Tab = 'Look' | 'Sound' | 'Keys' | 'Save' | 'About'
export const tabsOf = (isMobile: boolean): Tab[] =>
  isMobile ? ['Look', 'Sound', 'Save', 'About'] : ['Look', 'Sound', 'Keys', 'Save', 'About']

/** Opens a part of the menu, since it opens where it was left. */
export async function openMenu(page: Page, tab: Tab) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Menu' }).getByRole('button', { name: tab }).click()
}

export async function loadSave(page: Page, save: string) {
  await openMenu(page, 'Save')
  await page.getByLabel('Paste a save here').fill(save)
  await page.getByRole('button', { name: 'Replace my game with this' }).click()
}

type Resource = 'ore' | 'alloy' | 'hours' | 'charge' | 'insight' | 'flow' | 'plates' | 'signals'

/** Parts of a save that tests change. */
interface Changes {
  clock?: number
  stock?: Partial<Record<Resource, number>>
  editions?: { number: number; acclaim: number; lifetime: number; can_forget: boolean }
  /** Levels that differ from two of everything. */
  owned?: Record<string, number>
  /** Whether helpers play the player's own boards. */
  helping?: boolean
}

/** A game with every page open and two bots in each game. */
export function busyGame({
  owned,
  editions,
  stock,
  helping = false,
  ...changes
}: Changes = {}): string {
  const save = sample()
  const { sudoku, pipes, nonogram, arrows } = sample('-opened').game
  Object.assign(save.game, { sudoku, pipes, nonogram, arrows })
  for (const desk of [sudoku, pipes, nonogram, arrows]) desk.number = 1
  Object.assign(
    save.game.editions,
    { number: 5, acclaim: 7, lifetime: 2e10, can_forget: true },
    editions,
  )
  save.game.records.finished = save.game.editions.number - 1
  Object.assign(save.game, { clock: Date.now() }, changes)
  Object.assign(save.game.stock, stock)
  save.game.helpers.on.fill(helping)
  // Other themes would announce it on top of the page.
  save.game.feats.got.push('reskin')
  const usual = {
    // Needs others that some tests do without.
    minesDensity: 0,
    sudokuDesk: 1,
    sudokuCrew: 2,
    pipesDesk: 1,
    pipesCrew: 2,
    nonogramDesk: 1,
    nonogramCrew: 2,
    arrowsDesk: 1,
    arrowsCrew: 2,
  }
  const levels = Object.entries<number>({ ...save.game.owned, ...usual, ...owned })
  save.game.owned = Object.fromEntries(levels.filter(([, level]) => level > 0))
  // Every new board comes with these.
  sudoku.erasers = owned?.sudokuEraser ?? 0
  pipes.rubber = owned?.pipesRubber ?? 0
  nonogram.erasers = owned?.nonogramEraser ?? 0
  nonogram.rollers = owned?.nonogramRoller ?? 0
  return pack(save)
}

/** Without these, a tower has three pegs and disks move one at a time. */
export const plainTower = { towerPeg: 0, towerGrip: 0 }

/** Without these, a snake is on a court of 10 by 10 with one piece of food. */
export const plainSnake = {
  snakeCourt: 0,
  snakeFood: 0,
  snakeSkin: 0,
  snakeHelper: 0,
  snakeBrake: 0,
}

export const upgrade = (page: Page, id: string) => page.locator(`[data-upgrade="${id}"]`)

export const go = (page: Page, name: string) =>
  page
    .getByRole('navigation')
    // In plain words, it has another name.
    .getByRole('button', { name: name === 'Training' ? /Training|Progress/ : name })
    .click()

/** What the page says is in stock, such as "1.33M". */
export const stock = (page: Page, name: Resource) => page.locator(`[data-stock="${name}"]`)

/** From now on there is another release, which has all of its files again. */
export async function release(page: Page, whole: () => Promise<void>) {
  await page.route(/\/$/, async (route) => {
    const response = await route.fetch()
    // Another name for the same file.
    const body = (await response.text()).replace('assets/main-', 'assets/../assets/main-')
    await whole()
    await route.fulfill({ response, body })
  })
}
