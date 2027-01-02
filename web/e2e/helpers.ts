import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync, inflateSync } from 'node:zlib'
import {
  test as base,
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test'
import axe, { type AxeResults } from 'axe-core'
import { calm, enter, NOW, pass } from './world'

export { calm, NOW, pass, sleep } from './world'

interface Settings {
  /** Whether time waits for the test. */
  held: boolean
  /** The shortest timers of the page that wait as well, in milliseconds. */
  least: number
}

/**
 * Lets the pages of a browser take place in the world of the tests. Resolves to a function
 * that fails if any of them has thrown an error at any time.
 */
async function settle(context: BrowserContext, settings: Settings) {
  const errors: Error[] = []
  const cut = new Set<string>()
  context.on('weberror', (error) => errors.push(error.error()))
  context.on('requestfailed', (request) => {
    if (/ABORT/i.test(request.failure()?.errorText ?? '')) cut.add(request.url())
  })
  await enter(context, settings)
  return () => {
    // Browsers call it an error if a page is left while it still loads something.
    const own = errors.filter(({ message }) => ![...cut].some((url) => message.includes(url)))
    expect(own, 'errors on the page').toEqual([])
  }
}

export const test = base.extend<Settings & { world: void; stranger: Page }>({
  held: [true, { option: true }],
  least: [1000, { option: true }],
  world: [
    async ({ context, held, least }, use) => {
      const check = await settle(context, { held, least })
      await use()
      check()
    },
    { auto: true },
  ],
  /** A page in another browser, which knows nothing of the first. */
  stranger: async ({ browser, held, least }, use) => {
    const context = await browser.newContext()
    const check = await settle(context, { held, least })
    await use(await context.newPage())
    check()
    await context.close()
  },
})

/** Brings everything that moves to its end, so that things can be measured. */
export async function still(page: Page) {
  await calm(page)
  await page.evaluate(async () => {
    await document.fonts.ready
    for (let quiet = 0; quiet < 2; quiet++) {
      await window.frame()
      for (const one of document.getAnimations()) {
        // Those that follow the scroll bar never end, and neither do clouds.
        const ends = one.effect?.getComputedTiming().endTime !== Infinity
        if (one.timeline !== document.timeline || one.playState !== 'running' || !ends) continue
        one.finish()
        quiet = -1
      }
    }
  })
}

/**
 * Lets time pass until something is there, however many boards that takes. This time is
 * not real, so it is the same on every machine.
 */
export async function passUntil(page: Page, there: Locator) {
  for (let tries = 0; tries < 120 && !(await there.first().isVisible()); tries++) {
    await pass(page, 10)
    await calm(page)
  }
  await expect(there.first()).toBeVisible()
}

/** What people who can't see well would trip over. */
export async function faults(page: Page) {
  await still(page)
  const look = () =>
    page.evaluate(async () => {
      const { axe } = window as unknown as { axe?: { run?: (how: object) => Promise<AxeResults> } }
      const found = await axe?.run?.({ resultTypes: ['violations'] })
      return found && { violations: found.violations, checked: found.passes.length }
    })
  // The checker is large, and stays until the page is loaded again.
  const { violations, checked } = (await look()) ?? (await page.evaluate(axe.source).then(look))!
  expect(checked, 'rules that have been checked').toBeGreaterThan(10)
  return violations
}

/**
 * Notes everything that certain elements ever say from now on, however soon they are gone.
 * Resolves to a function that tells what they have said.
 */
export async function overheard(page: Page, selector: string) {
  const heard = await page.evaluateHandle((selector) => {
    const heard: string[] = []
    const listen = () => {
      for (const one of document.querySelectorAll(selector)) {
        const words = one.textContent.trim()
        if (words && !heard.includes(words)) heard.push(words)
      }
    }
    listen()
    const changes = { childList: true, subtree: true, characterData: true }
    new MutationObserver(listen).observe(document, changes)
    return heard
  }, selector)
  return () => heard.jsonValue()
}

/** Every look that the menu offers. */
export const looks = [
  'book',
  'terminal',
  'crt',
  'editor',
  'research',
  'garden',
  'toybox',
  'film',
  'stream',
  'novel',
]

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

interface Start {
  asksForFile?: boolean
  /** The game goes on with this one, as if it had been played here before. */
  save?: string
  /** Whether that save has a copy in a file. */
  copied?: boolean
}

/** Puts a save where the game will find it. */
async function keep(page: Page, { save, copied }: Start) {
  await page.goto('/icon.svg')
  const text = JSON.stringify(unpack(save!))
  await page.evaluate(
    async ([text, copied]) => {
      const folder = copied && (await navigator.storage.getDirectory())
      const file = folder && (await folder.getFileHandle('mine.txt', { create: true }))
      const request = indexedDB.open('still-thinking', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('saves')
      await new Promise((resolve, reject) => {
        request.onsuccess = resolve
        request.onerror = () => reject(request.error)
      })
      const written = request.result.transaction('saves', 'readwrite')
      written.objectStore('saves').put(text, 'current')
      if (file) written.objectStore('saves').put(file, 'file')
      await new Promise((resolve, reject) => {
        written.oncomplete = resolve
        written.onabort = () => reject(written.error)
      })
      request.result.close()
    },
    [text, copied] as const,
  )
}

/** Opens the game as somebody who has read the picture cards before. */
export async function open(page: Page, path = '/', start: Start = {}) {
  if (start.save) await keep(page, start)
  if (!start.asksForFile) await decided(page)
  await page.addInitScript(() => {
    localStorage.setItem(
      'still-thinking:met',
      JSON.stringify([
        'mines',
        'merge',
        'tower',
        'snake',
        'sudoku',
        'pipes',
        'nonogram',
        'arrows',
        'password',
        'reversi',
        'life',
      ]),
    )
  })
  // A tab that has been here before would go on where it was.
  if (page.url().startsWith('http')) {
    await page.goto('/icon.svg')
    await page.evaluate(() => sessionStorage.clear())
  }
  await page.goto(path)
  await expect(cell(page, 0)).toBeVisible()
  await calm(page)
  // Until the sticker for another look has been announced.
  if (path.includes('theme=') && !start.save) await pass(page, 6)
}

const arrive = async (page: Page, go: () => Promise<unknown>) => {
  // Everything is written down by then.
  await calm(page)
  await go()
  await expect(page.locator('main h2').first()).toBeVisible()
  await calm(page)
}

/** Loads the page again, as somebody who comes back at once. */
export const reload = (page: Page) => arrive(page, () => page.reload())

/** Goes on with the same game at another address. */
export const visit = (page: Page, path: string) => arrive(page, () => page.goto(path))

type Resource = 'ore' | 'alloy' | 'hours' | 'charge' | 'insight' | 'flow' | 'plates' | 'signals'
type Stock = Record<Resource, number>

/** So much of everything. */
export const plenty = (amount: number): Stock => ({
  ore: amount,
  alloy: amount,
  hours: amount,
  charge: amount,
  insight: amount,
  flow: amount,
  plates: amount,
  signals: amount,
})

/** One of the samples that the engine is tested with. Only here, it becomes a save. */
export function sample(name = '', version = 7) {
  const file = `../../crates/engine/tests/saves/v${version}${name}.json`
  const { sample } = JSON.parse(readFileSync(join(import.meta.dirname, file), 'utf8'))
  return { version, game: sample }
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
  Object.assign(save.game, { clock: NOW })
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

/** Suppress only WebGL, keeping the browser's normal 2D canvas options. */
export const withoutWebGL = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
      apply(get, canvas, args) {
        return /^webgl/.test(args[0]) ? null : Reflect.apply(get, canvas, args)
      },
    })
  })

/** Hands out files of the browser itself, since nobody is there to pick one. */
export const withFiles = (page: Page, name = 'mine.txt') =>
  page.addInitScript((name) => {
    const pick = async () =>
      (await navigator.storage.getDirectory()).getFileHandle(name, { create: true })
    Object.assign(window, {
      showSaveFilePicker: pick,
      showOpenFilePicker: async () => [await pick()],
    })
  }, name)

/** Opens a part of the menu, since it opens where it was left. */
export async function openMenu(page: Page, tab: Tab) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Menu' }).getByRole('button', { name: tab }).click()
}

/** Goes on with another game. The menu does the same with what is pasted there. */
export async function loadSave(page: Page, save: string) {
  await page.evaluate((save) => window.hand(save), save)
  await calm(page)
}

/** Parts of a save that tests change. */
interface Changes {
  clock?: number
  stock?: Partial<Stock>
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
  Object.assign(save.game, { clock: NOW }, changes)
  Object.assign(save.game.stock, plenty(1e12), stock)
  save.game.helpers.on.fill(helping)
  // The next boards are like the ones on the desk.
  save.game.settings.picks = {}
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

type Desks = Record<string, object>

/**
 * The late games in this state, with nobody at their boards but the player, and
 * with every tool there is, but for those whose level is given.
 */
export function lateGames(desks: Desks, owned: Record<string, number> = {}): string {
  const save = sample('-guests')
  save.game.clock = NOW
  save.game.stock = plenty(1e40)
  const levels = Object.entries<number>({ ...save.game.owned, ...owned })
  save.game.owned = Object.fromEntries(levels.filter(([, level]) => level > 0))
  save.game.feats.got.push('reskin')
  for (const [name, desk] of Object.entries(desks)) {
    Object.assign(save.game[name], { alone: false }, desk)
  }
  return pack(save)
}

/** A lock with this state, in a game where agents play everything that it needs. */
export const locked = (
  desk: Record<string, unknown> = {},
  owned: Record<string, number> = {},
  others: Desks = {},
) =>
  lateGames(
    {
      ...others,
      password: {
        choices: ['mines', 'tower', 'snake', 'arrows'],
        code: ['mines', 'arrows', 'tower'],
        slots: [null, null, null],
        guesses: [],
        sticky: null,
        won: null,
        helped: false,
        ...desk,
      },
    },
    {
      passwordNotes: 0,
      passwordFill: 0,
      passwordSizes: 0,
      passwordSticky: 0,
      passwordHelper: 0,
      ...owned,
    },
  )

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

export async function go(page: Page, name: string) {
  const button = page
    .getByRole('navigation')
    // In plain words, it has another name.
    .getByRole('button', { name: name === 'Training' ? /Training|Progress/ : name })
  await button.click()
  await expect(button).toHaveAttribute('aria-current', 'page')
  await calm(page)
}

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
