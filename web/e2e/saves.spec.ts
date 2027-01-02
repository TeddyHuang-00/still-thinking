import { expect, type Page } from '@playwright/test'
import {
  almostSolved,
  board,
  busyGame,
  calm,
  cell,
  go,
  loadSave,
  NOW,
  open,
  openMenu,
  pack,
  pass,
  release,
  reload,
  sample,
  test,
  unpack,
  withFiles,
} from './helpers'

/** Reads the stored save, replaces it, or simulates losing just the save with null. */
const stored = (page: Page, value?: string | null) =>
  page.evaluate(
    (value) =>
      new Promise<string>((resolve, reject) => {
        const opening = indexedDB.open('still-thinking', 1)
        // Only the game makes one, and it would find this one empty.
        opening.onupgradeneeded = () => opening.transaction!.abort()
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          const transaction = opening.result.transaction('saves', 'readwrite')
          const store = transaction.objectStore('saves')
          if (value === null) store.delete('current')
          else if (value !== undefined) store.put(value, 'current')
          const reading = store.get('current')
          transaction.oncomplete = () => {
            opening.result.close()
            resolve(reading.result ?? '')
          }
        }
      }),
    value,
  )

/** Pastes a save into the menu, and asks for it. */
async function paste(page: Page, save: string) {
  await openMenu(page, 'Save')
  await page.getByLabel('Paste a save here').fill(save)
  await page.getByRole('button', { name: 'Review save' }).click()
}

test('unlocking an old desk again leaves the current game in focus', async ({ page }) => {
  await open(page, '/', { save: busyGame() })
  await go(page, '2048')
  await loadSave(page, almostSolved())
  await expect(page.locator('main h2').first()).toContainText('Minesweeper')
  await loadSave(page, busyGame())
  await expect(page.locator('nav [aria-current]')).toHaveAccessibleName('Minesweeper')
})

test('a copied save can be loaded in another browser', async ({ page, stranger, browserName }) => {
  // Without a window, Chromium needs to be told that copying is fine.
  if (browserName === 'chromium') await page.context().grantPermissions(['clipboard-write'])
  await open(page)
  await cell(page, 20).click()
  await expect(cell(page, 20)).toHaveAccessibleName(/clear/)
  const expected = await board(page)
  await openMenu(page, 'Save')
  await page.getByRole('button', { name: 'Copy save' }).click()
  await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
  // Pasting is the one way to read the clipboard that every browser allows.
  const field = page.getByLabel('Paste a save here')
  await field.press('ControlOrMeta+v')
  await expect(field).not.toHaveValue('')

  await open(stranger)
  expect(await board(stranger)).not.toEqual(expected)
  await paste(stranger, await field.inputValue())
  await stranger.getByRole('button', { name: 'Replace my game with this' }).click()
  await expect(stranger.getByRole('dialog')).toBeHidden()
  await expect(cell(stranger, 20)).toHaveAccessibleName(/clear/)
  expect(await board(stranger)).toEqual(expected)
})

test('blocked copying leaves selectable save text and no backup sticker', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await open(page)
  await loadSave(page, almostSolved())
  await openMenu(page, 'Save')
  await page.getByRole('button', { name: 'Copy save' }).click()
  await expect(page.getByRole('button', { name: 'The browser blocked copying' })).toBeVisible()
  await calm(page)
  expect(JSON.parse(await stored(page)).game.feats.got).not.toContain('backup')
  const manual = page.getByRole('textbox', { name: 'Copy save' })
  await expect(manual).toBeVisible()
  expect(unpack(await manual.inputValue()).game.mines.number).toBe(5)
})

/** Restrict storage inside the worker, leaving the test able to read the result. */
async function restrictStorage(page: Page, deny: string) {
  await page.addInitScript((deny) => {
    const Actual = window.Worker
    window.Worker = class extends Actual {
      constructor(url: string | URL, options?: WorkerOptions) {
        const module = (text: string) =>
          URL.createObjectURL(new Blob([text], { type: 'text/javascript' }))
        super(
          module(`import '${module(deny)}'; import '${new URL(url, document.baseURI)}'`),
          options,
        )
      }
    }
  }, deny)
}

test('a game in memory offers a download when the database is denied', async ({ page }) => {
  await withFiles(page)
  await restrictStorage(
    page,
    "IDBFactory.prototype.open = () => {throw new DOMException('Denied', 'SecurityError')}",
  )
  await open(page)
  await expect(page.getByRole('alert')).toContainText('save')
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await openMenu(page, 'Save')
  await expect(page.getByText(/saves itself/)).toBeHidden()
  const received = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download a copy' }).click()
  expect((await received).suggestedFilename()).toBe('still-thinking.txt')
})

test('a bad save is refused and the game is kept', async ({ page }) => {
  await open(page)
  await loadSave(page, almostSolved())
  await expect(cell(page, 62)).toHaveAccessibleName(/clear/)
  const before = await board(page)
  for (const bad of ['not a save!', pack({}), almostSolved().slice(0, 200)]) {
    await paste(page, bad)
    await expect(page.getByRole('alert')).toContainText('Nothing was replaced')
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toBeHidden()
    await calm(page)
    expect(await board(page)).toEqual(before)
  }
  await reload(page)
  expect(await board(page)).toEqual(before)
})

for (const clock of [1e50, null]) {
  test(`an unusable date (${clock}) still lets the player compare and decline a save`, async ({
    page,
  }) => {
    const other = sample('-guests')
    other.game.clock = clock
    await open(page)
    const before = await board(page)
    await paste(page, pack(other))
    const choice = page.getByRole('dialog', { name: 'Which game goes on?' })
    await expect(choice.getByRole('region', { name: 'Imported save' })).toContainText(
      'Last played —',
    )
    await choice.getByRole('button', { name: 'Not now' }).click()
    await expect(choice).toBeHidden()
    expect(await board(page)).toEqual(before)
  })
}

test('a damaged download date cannot lock the player out of manual backups', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'showSaveFilePicker')
    localStorage.setItem('still-thinking:downloads', '["1e50"]')
  })
  await open(page)
  await openMenu(page, 'Save')
  await expect(page.getByRole('button', { name: 'Download a copy' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open a copy…' })).toBeVisible()
  await expect(page.locator('dialog .file [role="status"]')).toHaveCount(0)
})

test('an unlinked file can be downloaded, reviewed and restored in a different browser', async ({
  page,
  stranger,
}, info) => {
  // Incomplete picker APIs must not make either end of the transfer depend on a link.
  for (const tab of [page, stranger]) {
    await tab.addInitScript(() => {
      if ('showSaveFilePicker' in window) {
        Object.defineProperty(window, 'showSaveFilePicker', { value: undefined })
      }
    })
  }
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  const before = await board(page)
  await openMenu(page, 'Save')
  const menu = page.getByRole('dialog', { name: 'Menu' })
  await expect(menu).toContainText('can’t stay linked')
  await expect(menu).toContainText('compare')
  await expect(menu).not.toContainText('Menu → Save')
  const received = page.waitForEvent('download')
  await menu.getByRole('button', { name: 'Download a copy' }).click()
  const saved = info.outputPath('still-thinking.txt')
  await (await received).saveAs(saved)

  await open(stranger)
  expect(await board(stranger)).not.toEqual(before)
  await openMenu(stranger, 'Save')
  const file = stranger.waitForEvent('filechooser')
  await stranger.getByRole('button', { name: 'Open a copy…' }).click()
  await (await file).setFiles(saved)
  const preview = stranger.getByRole('dialog', { name: 'Which game goes on?' })
  await preview.getByRole('button', { name: 'Replace my game with this' }).click()
  await expect(stranger.getByRole('dialog')).toBeHidden()
  await reload(stranger)
  expect(await board(stranger)).toEqual(before)
  await openMenu(stranger, 'Save')
  await expect(stranger.getByRole('button', { name: 'Download a copy' })).toBeVisible()
  await expect(stranger.getByRole('button', { name: 'Stop copying' })).toHaveCount(0)
})

test('selecting a file previews it without changing the game', async ({ page }) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, 'showSaveFilePicker'))
  await open(page, '/?theme=film', { save: almostSolved() })
  await pass(page, 6)
  await openMenu(page, 'Save')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Open a copy…' }).click()
  const picker = await chooser
  await picker.setFiles({
    name: 'old.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(busyGame()),
  })
  const dialog = page.getByRole('dialog', { name: 'Which game goes on?' })
  await expect(dialog.getByRole('region', { name: 'Imported save' })).toContainText('Round 5')
  expect(JSON.parse(await stored(page)).game.editions.number).toBe(1)
  await dialog.getByRole('button', { name: 'Not now' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(cell(page, 62)).toHaveAccessibleName(/clear/)
})

test('a missing save update leaves the current game playable', async ({ page }) => {
  await page.route(/\/assets\/step-[^/]+\.js$/, (route) => route.abort())
  await open(page, '/', { save: almostSolved() })
  await paste(page, pack(sample('-new', 6)))
  await expect(page.getByRole('alert')).toContainText('check your connection')
  await page.getByRole('button', { name: 'Close' }).click()
  await cell(page, 63).click()
  await expect(cell(page, 63)).toHaveAccessibleName(/clear/)
})

test('a missing update at startup offers a retry without suggesting a reset', async ({ page }) => {
  await open(page)
  const older = JSON.stringify(sample('-new', 6))
  await stored(page, older)
  const step = /\/assets\/step-[^/]+\.js$/
  await page.route(step, (route) => route.abort())
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Check your connection')
  await expect(page.getByRole('button', { name: 'Start a new game' })).toHaveCount(0)
  expect((await stored(page)) === older).toBe(true)
  await page.unroute(step)
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(cell(page, 0)).toBeVisible()
})

test('a damaged save is reported and left alone until the player decides', async ({ page }) => {
  await open(page)
  await stored(page, 'damaged')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your save couldn’t be opened' })).toBeVisible()
  expect(await stored(page)).toBe('damaged')
  await page.getByRole('button', { name: 'Start a new game' }).click()
  await expect(page.getByRole('button', { name: 'Replace this save' })).toBeVisible()
  expect(await stored(page)).toBe('damaged')
  await page.getByRole('button', { name: 'Replace this save' }).click()
  await expect(cell(page, 0)).toBeVisible()
})

test('public news stays available when the game cannot read its save', async ({ page }) => {
  await open(page)
  await stored(page, 'damaged')
  await page.reload()
  const problem = page.getByRole('heading', { name: 'Your save couldn’t be opened' })
  await expect(problem).toBeVisible()
  await openMenu(page, 'About')
  await page.getByRole('button', { name: 'See what’s new' }).click()
  const news = page.getByRole('dialog', { name: 'What’s new' })
  await expect(news).toContainText('Now in Russian')
  await expect(news).not.toContainText('A new game: Password')
  await news.getByRole('button', { name: 'Close' }).click()
  await expect(problem).toBeVisible()
  expect(await stored(page)).toBe('damaged')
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
  await calm(page)
  expect(await stored(page)).toContain('stock')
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

test('only one tab plays at a time, and progress moves with it', async ({ page, context }) => {
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  const expected = await board(page)

  const second = await context.newPage()
  await second.goto('/')
  const take = second.getByRole('button', { name: 'Play here instead' })
  await expect(second.locator('#wait')).toHaveCount(0)
  await pass(second, 1)
  await expect(take, 'the first one may be about to leave').toBeHidden()
  await pass(second, 1)
  await take.click()
  await expect(cell(second, 27)).toBeVisible()
  expect(await board(second)).toEqual(expected)
  await expect(page.getByText('Already open in another tab')).toBeVisible()
})

test('the game runs without a safe connection', async ({ page, baseURL, browserName }) => {
  test.skip(browserName === 'firefox', 'workers there don’t ask the test for their script')
  // Such as from another computer in the same house. Browsers hold back a lot there.
  await page.route('http://game.test/**', async (route) => {
    const { pathname, search } = new URL(route.request().url())
    await route.fulfill({ response: await route.fetch({ url: baseURL + pathname + search }) })
  })
  await open(page, 'http://game.test/')
  expect(await page.evaluate(() => isSecureContext)).toBe(false)
  await cell(page, 0).click()
  await calm(page)
  const before = await board(page)
  await reload(page)
  expect(await board(page)).toEqual(before)
})

test.describe('a copy in a file', () => {
  const inFile = (page: Page, text?: string, name = 'mine.txt') =>
    page.evaluate(
      async ({ text, name }) => {
        const folder = await navigator.storage.getDirectory()
        const file = await folder.getFileHandle(name, { create: true })
        if (text !== undefined) {
          const writable = await file.createWritable()
          await writable.write(text)
          await writable.close()
        }
        return (await file.getFile()).text()
      },
      { text, name },
    )

  /** Says so once the file is complete. Nobody can read it while it is being replaced. */
  const copied = (page: Page) =>
    page.getByRole('banner').getByRole('button', { name: /^Copied to mine\.txt at \d/ })

  test('a long file name fits both the save menu and the comparison', async ({ page }) => {
    const name = 'stillthinking'.repeat(10) + '.txt'
    await page.setViewportSize({ width: 320, height: 568 })
    await withFiles(page, name)
    await open(page, '/', { save: almostSolved() })
    await cell(page, 63).click()
    await pass(page, 6)
    await inFile(page, busyGame(), name)
    await openMenu(page, 'Save')
    await page.getByRole('button', { name: 'Use a file I have' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu).toContainText(name)
    const over = () =>
      page
        .locator('dialog[open]')
        .last()
        .evaluate((el) => el.scrollWidth - el.clientWidth)
    expect.soft(await over()).toBe(0)
    await menu.getByRole('button', { name: 'Close' }).click()
    const preview = page.getByRole('dialog', { name: 'Which game goes on?' })
    await expect(preview).toContainText(name)
    expect(await over()).toBe(0)
  })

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
    await calm(page)
    const solved = async () => unpack(await inFile(page)).game.mines.solved
    expect(await solved(), 'not after every move').toBe(3)
    const first = await copied(page).getAttribute('aria-label')
    await pass(page, 31)
    await expect(copied(page)).not.toHaveAccessibleName(first!)
    expect(await solved()).toBe(4)

    // Without waiting for the next one.
    await page.getByRole('button', { name: 'New board' }).click()
    await calm(page)
    await reload(page)
    await expect(copied(page)).toBeVisible()
    expect(unpack(await inFile(page)).game.mines.number).toBe(6)
    await expect(page.getByRole('dialog')).toBeHidden()
  })

  test('a missing local game cannot overwrite its own backup with a fresh board', async ({
    page,
  }) => {
    await withFiles(page)
    await open(page, '/', { save: busyGame(), copied: true })
    await expect(copied(page)).toBeVisible()
    await page.goto('/icon.svg')
    await stored(page, null)
    await page.goto('/')
    await expect(copied(page)).toBeVisible()
    expect(unpack(await inFile(page)).game.editions.number).toBe(5)
    await expect(page.getByRole('navigation').getByText('Nonogram')).toBeVisible()
    expect(JSON.parse(await stored(page)).game.editions.number).toBe(5)
  })

  test('an import stops safely when the browser cannot forget the old backup', async ({ page }) => {
    await withFiles(page)
    await restrictStorage(
      page,
      "IDBObjectStore.prototype.delete = () => {throw new DOMException('Denied', 'SecurityError')}",
    )
    await open(page, '/', { save: almostSolved(), copied: true })
    await expect(copied(page)).toBeVisible()
    const original = await inFile(page)
    await paste(page, busyGame())
    await page.getByRole('button', { name: 'Replace my game with this' }).click()
    await expect(page.getByRole('alert')).toContainText('couldn’t update the backup settings')
    expect(JSON.parse(await stored(page)).game.editions.number).toBe(1)
    expect((await inFile(page)) === original).toBe(true)
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByText('3 solved')).toBeVisible()
  })

  for (const [linked, imported, fileVersion, importedVersion] of [
    [almostSolved, busyGame, 1, 5],
    [busyGame, () => pack(sample('-new')), 5, 1],
  ] as const) {
    test(`an undecided import preserves both games through a reload from Version ${fileVersion}`, async ({
      page,
    }) => {
      await withFiles(page)
      await open(page, '/', { save: linked(), copied: true })
      await expect(copied(page)).toBeVisible()
      const original = await inFile(page)
      await paste(page, imported())
      await page.getByRole('button', { name: 'Replace my game with this' }).click()
      const dialog = page.getByRole('dialog', { name: 'Which game goes on?' })
      const file = dialog.getByRole('region', { name: 'In the file' })
      const browser = dialog.getByRole('region', { name: 'In this browser' })
      await expect(file).toContainText(`Version ${fileVersion}`)
      await dialog.getByRole('button', { name: 'Close' }).click()
      await reload(page)
      await expect(browser).toContainText(`Version ${importedVersion}`)
      await expect(file).toContainText(`Version ${fileVersion}`)
      expect((await inFile(page)) === original).toBe(true)
    })
  }

  test('everybody can see how the copy is doing', async ({ page }) => {
    await withFiles(page)
    await open(page, '/', { asksForFile: true })
    await loadSave(page, busyGame())
    const notice = page.getByRole('complementary', { name: 'Your save' })
    const sign = page.getByRole('banner').getByRole('button', { name: /mine\.txt/ })
    await expect(notice).toBeVisible()
    await expect(sign).toBeHidden()
    await notice.getByRole('button', { name: 'Keep a copy in a file' }).click()
    await expect(notice).toContainText('Linked. mine.txt gets a fresh copy every 30 seconds.')
    await expect(sign).toHaveAccessibleName(/^Copied to mine\.txt at \d/)
    const first = await sign.getAttribute('aria-label')
    await notice.getByRole('button', { name: 'Close' }).click()
    await expect(notice).toBeHidden()
    await pass(page, 31)
    await expect(sign).not.toHaveAccessibleName(first!)
    await expect(sign).toHaveAccessibleName(/^Copied to/)

    // Somebody has put something else there.
    await inFile(page, 'a shopping list')
    await pass(page, 31)
    await expect(sign).toHaveAccessibleName('Not copied to mine.txt')
    await expect(notice).toContainText('mine.txt is gone, or can’t be written')
    await notice.getByRole('button', { name: 'Not now' }).click()
    await pass(page, 31)
    await expect(notice, 'told once').toBeHidden()
    expect(await inFile(page)).toBe('a shopping list')

    await sign.click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await menu.getByRole('button', { name: 'Stop copying' }).click()
    await menu.getByRole('button', { name: 'Close' }).click()
    await expect(sign).toBeHidden()
  })

  test('a file that can’t be used says so', async ({ page }) => {
    await withFiles(page)
    await open(page, '/', { asksForFile: true })
    await inFile(page, 'a shopping list')
    await loadSave(page, busyGame())
    const notice = page.getByRole('complementary', { name: 'Your save' })
    await notice.getByRole('button', { name: 'Keep a copy in a file' }).click()
    await expect(notice).toContainText('That file wasn’t used')
    await expect(page.getByRole('banner').getByRole('button', { name: /mine/ })).toBeHidden()
  })

  test('browsers that can’t keep one say so', async ({ page }) => {
    await page.addInitScript(() => Reflect.deleteProperty(window, 'showSaveFilePicker'))
    await open(page, '/', { asksForFile: true })
    await loadSave(page, busyGame())
    const notice = page.getByRole('complementary', { name: 'Your save' })
    await expect(notice).toContainText('can’t stay linked')
    const download = page.waitForEvent('download')
    await notice.getByRole('button', { name: 'Download a copy' }).click()
    expect((await download).suggestedFilename()).toBe('still-thinking.txt')
    await expect(notice).toContainText('compare')
    await expect(notice).toContainText('Menu → Save')
    await notice.getByRole('button', { name: 'Close' }).click()
    // Until the sticker for it has been announced.
    await pass(page, 6)
    await openMenu(page, 'Save')
    await expect(
      page.getByText(/^Copy requested .*\d.*Check your browser’s downloads/),
    ).toBeVisible()
  })

  test('the player chooses between two games by what is in them', async ({ page }) => {
    await withFiles(page)
    await open(page)
    await loadSave(page, almostSolved())
    await cell(page, 63).click()
    // Until the sticker for it has been announced.
    await pass(page, 6)
    const other = busyGame({ clock: NOW - 86_400_000 })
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
    await pass(page, 60)
    expect(await inFile(page)).toBe(other)
    await openMenu(page, 'Save')
    await page.getByRole('button', { name: 'Choose' }).click()
    await file.getByRole('button', { name: 'Go on with this one' }).click()
    await expect(page.getByRole('navigation').getByText('Nonogram')).toBeVisible()
    await expect(copied(page)).toBeVisible()
    expect(unpack(await inFile(page)).game.editions.number).toBe(5)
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
    await reload(page)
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

test('a report can leave the save out before GitHub opens', async ({ page, context }) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'a form' }))
  await open(page)
  await page.getByRole('button', { name: 'Feedback' }).click()
  const include = page.getByRole('switch', { name: 'Include my save' })
  await expect(include).toBeChecked()
  await include.click()
  await page.getByRole('button', { name: 'An idea' }).click()
  await page.getByRole('button', { name: 'A problem' }).click()
  await expect(include).not.toBeChecked()
  const [form] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('button', { name: 'Go to GitHub' }).click(),
  ])
  await form.waitForURL('https://github.com/**')
  const fields = new URL(form.url()).searchParams
  expect(fields.get('template')).toBe('problem.yml')
  expect(fields.has('save')).toBe(false)
})

test('a damaged save is left out of a report unless requested', async ({ page }) => {
  await open(page)
  await stored(page, 'damaged')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your save couldn’t be opened' })).toBeVisible()
  await page.getByRole('button', { name: 'Feedback' }).click()
  const include = page.getByRole('switch', { name: 'Include my save' })
  await expect(include).toBeVisible()
  await expect(include).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Go to GitHub' })).toBeEnabled()
})

test('a long save explains the manual step only when included', async ({ page }) => {
  await open(page)
  await stored(page, JSON.stringify(Array.from({ length: 8000 }, (_, index) => index)))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your save couldn’t be opened' })).toBeVisible()
  await page.getByRole('button', { name: 'Feedback' }).click()
  const include = page.getByRole('switch', { name: 'Include my save' })
  await include.click()
  const dialog = page.getByRole('dialog')
  const note = dialog.getByText(/Your save won’t fit in a link/)
  await expect(note).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Copy save' })).toBeVisible()
  await include.click()
  await expect(note).toBeHidden()
  await expect(dialog.getByRole('button', { name: 'Copy save' })).toBeHidden()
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
  await calm(page)
  await page.unroute(/assets\/Pipes-.*\.js/)
  await page.route(/assets\/Pipes-.*\.js$/, (route) => route.fulfill({ status: 404 }))
  await release(page, () => page.unroute(/assets\/Pipes-.*\.js$/))
  await go(page, 'Minesweeper')
  // Starts the page again.
  await page.getByRole('navigation').getByRole('button', { name: 'Pipes' }).click()
  await expect(page.locator('script[src*="../assets/main-"]')).toBeAttached()
  await expect(page.locator('main h2').first()).toBeVisible()
  await go(page, 'Pipes')
  await expect(page.getByRole('heading', { name: 'Switchboard #1' })).toBeVisible()
})
