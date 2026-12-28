import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

const theme = (page: Page) => page.locator('html').getAttribute('data-theme')

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('radio', { name }).check({ force: true })
}

test('a theme says how much of it has arrived', async ({ page }) => {
  await open(page)
  let arrive = () => {}
  const arrived = new Promise<void>((resolve) => (arrive = resolve))
  await page.route(/\.webp$/, async (route) => {
    await arrived
    await route.continue()
  })
  await choose(page, 'Toy box')
  await expect(page.getByRole('progressbar', { name: 'Fetching the theme' })).toBeVisible()
  expect(await theme(page)).toBe('book')
  arrive()
  await expect(page.getByRole('progressbar')).toBeHidden()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'toybox')
})

test('everything stays as it is without a connection', async ({ page }) => {
  await open(page)
  await page.route(/\.webp$/, (route) => route.abort())
  await choose(page, 'Toy box')
  await expect(page.getByText('The theme didn’t arrive.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Printout' })).toBeChecked()
  expect(await theme(page)).toBe('book')
})

test('the last wish counts', async ({ page }) => {
  await open(page)
  let arrive = () => {}
  const arrived = new Promise<void>((resolve) => (arrive = resolve))
  await page.route(/(wood|felt).*\.webp$/, async (route) => {
    await arrived
    await route.continue()
  })
  await choose(page, 'Toy box')
  await page.getByRole('radio', { name: 'Garden' }).check({ force: true })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'garden')
  arrive()
  await page.waitForTimeout(500)
  expect(await theme(page)).toBe('garden')
})

test('something can be seen before the game arrives', async ({ page }) => {
  let arrive = () => {}
  const arrived = new Promise<void>((resolve) => (arrive = resolve))
  await page.route(/assets\/main-.*\.js$/, async (route) => {
    await arrived
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'commit' })
  await expect(page.getByRole('status', { name: 'Loading' })).toBeVisible()
  arrive()
  await expect(page.locator('[data-cell="0"]')).toBeVisible()
  await expect(page.locator('#wait')).toHaveCount(0)
})

test.describe('with a cache of its own', () => {
  test.use({ serviceWorkers: 'allow' })

  test('the game opens without a connection', async ({ page, context }) => {
    await open(page)
    const files = () =>
      page.evaluate(async () => {
        const kept = await (await caches.open('still-thinking:files')).keys()
        const pages = await (await caches.open('still-thinking:pages')).keys()
        return { wasm: kept.some(({ url }) => url.endsWith('.wasm')), pages: pages.length }
      })
    await expect.poll(files, { timeout: 15_000 }).toEqual({ wasm: true, pages: 1 })
    await context.setOffline(true)
    const asked: string[] = []
    page.on('requestfailed', (request) => asked.push(request.url()))
    await page.reload()
    await expect(page.locator('[data-cell="0"]')).toBeVisible()
    expect(asked.filter((url) => url.includes('/assets/'))).toEqual([])
  })
})
