import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  board,
  busyGame,
  cell,
  go,
  loadSave,
  open,
  openMenu,
  pack,
  release,
  test,
  unpack,
} from './helpers'

/** Reads the stored save, or replaces it if `value` is given. */
const stored = (page: Page, value?: string) =>
  page.evaluate(
    (value) =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open('still-thinking', 1)
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('saves', 'readwrite')
          const store = transaction.objectStore('saves')
          if (value !== undefined) store.put(value, 'current')
          const reading = store.get('current')
          transaction.oncomplete = () => {
            opening.result.close()
            resolve(reading.result)
          }
        }
      }),
    value,
  )

test('a copied save can be loaded in another browser', async ({ browser, browserName }) => {
  // Without a window, Chromium needs to be told that copying is fine.
  const permissions = browserName === 'chromium' ? ['clipboard-write'] : []
  const first = await (await browser.newContext({ permissions })).newPage()
  await open(first)
  await cell(first, 20).click()
  await expect(cell(first, 20)).toHaveAccessibleName(/clear/)
  const expected = await board(first)
  await openMenu(first, 'Save')
  await first.getByRole('button', { name: 'Copy save' }).click()
  await expect(first.getByRole('button', { name: 'Copied' })).toBeVisible()
  // Pasting is the one way to read the clipboard that every browser allows.
  await first.getByLabel('Paste a save here').press('ControlOrMeta+v')
  const save = await first.getByLabel('Paste a save here').inputValue()

  const other = await (await browser.newContext()).newPage()
  await open(other)
  await loadSave(other, save)
  await expect(cell(other, 20)).toHaveAccessibleName(/clear/)
  expect(await board(other)).toEqual(expected)
})

test('a bad save is refused and the game is kept', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(cell(page, 62)).toHaveAccessibleName(/clear/)
  const before = await board(page)
  for (const bad of ['not a save!', pack({}), almostSolved().slice(0, 200)]) {
    await loadSave(page, bad)
    await expect(page.getByRole('alert')).toContainText('Nothing was replaced')
    await page.getByRole('button', { name: 'Close' }).click()
  }
  expect(await board(page)).toEqual(before)
})

test('a damaged save is reported and left alone until the player decides', async ({ page }) => {
  await open(page)
  await stored(page, 'damaged')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your save couldn’t be opened' })).toBeVisible()
  expect(await stored(page)).toBe('damaged')
  await page.getByRole('button', { name: 'Start a new game' }).click()
  await expect(cell(page, 0)).toBeVisible()
})

test('the game goes on saving after the browser has cut the connection', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Only Chromium can be told to do so')
  await open(page)
  const debug = await page.context().newCDPSession(page)
  const origin = new URL(page.url()).origin
  await debug.send('Storage.clearDataForOrigin', { origin, storageTypes: 'indexeddb' })
  await cell(page, 0).click()
  await expect(async () => expect(await stored(page)).toContain('stock')).toPass()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('starting over asks first', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(page.getByText('3 solved')).toBeVisible()
  await openMenu(page, 'Save')
  await page.getByRole('button', { name: 'Start over…' }).click()
  await page.getByRole('button', { name: 'Erase everything and start over' }).click()
  await expect(page.getByRole('heading', { name: 'Quarry #1' })).toBeVisible()
  await expect(page.getByText(/\d solved/)).toBeHidden()
})

test('only one tab plays at a time, and progress moves with it', async ({ context }) => {
  const first = await context.newPage()
  await open(first)
  await cell(first, 27).click()
  await expect(cell(first, 27)).toHaveAccessibleName(/clear/)
  const expected = await board(first)

  const second = await context.newPage()
  await second.goto('/')
  await second.getByRole('button', { name: 'Play here instead' }).click()
  await expect(cell(second, 27)).toBeVisible()
  expect(await board(second)).toEqual(expected)
  await expect(first.getByText('Already open in another tab')).toBeVisible()
})

test.describe('a copy in a file', () => {
  /** Hands out files of the browser itself, since nobody is there to pick one. */
  const withFiles = (page: Page) =>
    page.addInitScript(() => {
      const pick = async () =>
        (await navigator.storage.getDirectory()).getFileHandle('mine.txt', { create: true })
      Object.assign(window, {
        showSaveFilePicker: pick,
        showOpenFilePicker: async () => [await pick()],
      })
    })
  const inFile = (page: Page, text?: string) =>
    page.evaluate(async (text) => {
      const folder = await navigator.storage.getDirectory()
      const file = await folder.getFileHandle('mine.txt', { create: true })
      if (text !== undefined) {
        const writable = await file.createWritable()
        await writable.write(text)
        await writable.close()
      }
      return (await file.getFile()).text()
    }, text)

  test('the game is copied, and still is after a reload', async ({ page }) => {
    await withFiles(page)
    await open(page)
    await loadSave(page, almostSolved())
    await openMenu(page, 'Save')
    await page.getByRole('button', { name: 'Keep a copy in a file' }).click()
    await expect(page.getByText('Copied to mine.txt every 30 seconds')).toBeVisible()
    expect(unpack(await inFile(page)).game.mines.number).toBe(5)
    await page.getByRole('button', { name: 'Close' }).click()
    await cell(page, 63).click()
    await page.reload()
    await expect(cell(page, 0)).toBeVisible()
    await expect.poll(async () => unpack(await inFile(page)).game.mines.solved).toBe(4)
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('the player chooses between two games by what is in them', async ({ page }) => {
    await withFiles(page)
    await open(page)
    await loadSave(page, almostSolved())
    await cell(page, 63).click()
    const other = busyGame({ clock: Date.now() - 86_400_000 })
    await inFile(page, other)
    await openMenu(page, 'Save')
    await page.getByRole('button', { name: 'Use a file I have' }).click()
    await page.getByRole('button', { name: 'Close' }).click()
    const dialog = page.getByRole('dialog', { name: 'Which game goes on?' })
    const file = dialog.getByRole('region', { name: 'In the file' })
    await expect(file).toContainText('Parameters 7')
    await expect(file).toContainText('Version 5')
    await expect(dialog.getByRole('region', { name: 'In this browser' })).toContainText('Version 1')

    // Whoever is not sure yet loses nothing.
    await dialog.getByRole('button', { name: 'Close' }).click()
    expect(await inFile(page)).toBe(other)
    await openMenu(page, 'Save')
    await page.getByRole('button', { name: 'Choose' }).click()
    await file.getByRole('button', { name: 'Go on with this one' }).click()
    await expect(page.getByRole('navigation').getByText('Nonogram')).toBeVisible()
    await expect.poll(async () => unpack(await inFile(page)).game.editions.number).toBe(5)
  })

  test('is offered once there is something to lose', async ({ page }) => {
    await withFiles(page)
    await open(page, '/', { asksForFile: true })
    const offer = page.getByRole('complementary', { name: 'Your save' })
    await loadSave(page, almostSolved())
    await expect(page.getByText('3 solved')).toBeVisible()
    await expect(offer).toBeHidden()
    await loadSave(page, busyGame())
    await offer.getByRole('button', { name: 'Not now' }).click()
    await expect(offer).toBeHidden()
    await page.reload()
    await expect(cell(page, 0)).toBeVisible()
    await expect(offer).toBeHidden()
  })
})

test('a report comes with the page, the version and the save', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'a form' }))
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Hanoi')
  const version = await page.locator('meta[name="commit"]').getAttribute('content')
  expect(version).toMatch(/^[0-9a-f]{40}$/)
  await page.getByRole('button', { name: 'Feedback' }).click()
  await expect(page.getByRole('dialog')).toContainText(version!.slice(0, 7))
  const [form] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Go to GitHub' }).click(),
  ])
  await form.waitForURL('https://github.com/**')
  const fields = new URL(form.url()).searchParams
  expect(fields.get('page')).toBe('Hanoi')
  expect(fields.get('version')).toBe(version)
  expect(unpack(fields.get('save')!).game.editions.number).toBe(5)
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('an idea has a form of its own, without the save', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'a form' }))
  await open(page)
  await page.getByRole('button', { name: 'Feedback' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'An idea' }).click()
  await expect(page.getByRole('dialog')).toContainText('What would make the game better?')
  const [form] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Go to GitHub' }).click(),
  ])
  await form.waitForURL('https://github.com/**')
  const fields = new URL(form.url()).searchParams
  expect(fields.get('template')).toBe('idea.yml')
  expect(fields.get('page')).toBe('Minesweeper')
  expect(fields.has('save')).toBe(false)
})

test('a page that is gone since a new release comes with that release', async ({ page }) => {
  await page.route(/assets\/Pipes-.*\.js/, (route) => route.fulfill({ status: 404 }))
  await open(page)
  await loadSave(page, busyGame())
  await go(page, 'Pipes')
  // There is no other release yet, so nothing can be done about it.
  await expect(page.getByRole('heading', { name: 'This page didn’t arrive' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'This page didn’t arrive' })).toBeVisible()

  // The page has looked for one by now.
  await page.waitForLoadState('networkidle')
  await page.unroute(/assets\/Pipes-.*\.js/)
  await page.route(/assets\/Pipes-.*\.js$/, (route) => route.fulfill({ status: 404 }))
  await release(page, () => page.unroute(/assets\/Pipes-.*\.js$/))
  await go(page, 'Minesweeper')
  // The page may start again at any moment, and then a click gets lost.
  await expect(async () => {
    await go(page, 'Pipes')
    await expect(page.getByRole('heading', { name: 'Switchboard #1' })).toBeVisible({
      timeout: 2000,
    })
  }).toPass()
})
