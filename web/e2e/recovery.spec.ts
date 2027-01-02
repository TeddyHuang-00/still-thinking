import { expect } from '@playwright/test'
import { almostSolved, board, calm, cell, open, reload, stock, test, upgrade } from './helpers'

for (const [theme, button] of [
  ['book', 'Menu'],
  ['terminal', 'Search commands'],
  ['stream', 'Enlarge host'],
  ['novel', 'Hide the page'],
] as const) {
  test(`a new request survives the previous dialog closing on Escape, ${theme}`, async ({
    page,
  }) => {
    await open(page, `/?theme=${theme}`)
    await page.getByTitle(button, { exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // The browser dispatches cancel now and close later. A fast second
    // command can already reach the page in between.
    await dialog.evaluate(async (view: HTMLDialogElement, label) => {
      view.requestClose()
      await Promise.resolve()
      document.querySelector<HTMLButtonElement>(`button[title="${label}"]`)!.click()
    }, button)
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })
}

test('a menu still on its way can be dismissed without it opening later', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
  )
  await open(page)
  let finish = () => {}
  const wait = new Promise<void>((resolve) => (finish = resolve))
  await page.route(/\/assets\/Menu-[^/]+\.js$/, async (route) => {
    await wait
    await route.continue()
  })
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  try {
    const loading = page.getByRole('dialog')
    await expect(loading).toBeVisible()
    await loading.getByRole('button', { name: 'Close' }).click()
    await expect(loading).toBeHidden()
  } finally {
    finish()
  }
  await calm(page)
  await expect(page.getByRole('dialog')).toBeHidden()
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
})

test('a missing shop dictionary leaves the board and backup menu available', async ({
  page,
  browserName,
}) => {
  const words = /\/assets\/upgrades-[^/]+\.js$/
  await page.route(words, (route) => route.abort())
  await open(page, '/', { save: almostSolved() })
  await cell(page, 63).click()
  await expect(stock(page, 'ore')).toHaveText('216')
  const retry = page.getByRole('button', { name: /retry|try again/i }).first()
  await expect(retry).toBeVisible()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.unroute(words)
  if (browserName === 'firefox') await reload(page)
  else await retry.click()
  await expect(upgrade(page, 'minesYield')).toBeVisible()
  await expect(stock(page, 'ore')).toHaveText('216')
})

test('a missing menu can be opened again without losing a move', async ({ page, browserName }) => {
  const menu = /\/assets\/Menu-[^/]+\.js$/
  await page.route(menu, (route) => route.abort())
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  const before = await board(page)
  const button = page.getByRole('button', { name: 'Menu', exact: true })
  await button.click()
  const retry = page.getByRole('button', { name: /retry|try again|reload/i }).first()
  await expect(retry).toBeVisible()
  await page.unroute(menu)
  // Firefox remembers a failed import for the life of the document.
  if (browserName === 'firefox') {
    await reload(page)
    await button.click()
  } else {
    await retry.click()
  }
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible()
  expect(await board(page)).toEqual(before)
})
