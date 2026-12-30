import { expect, type Page } from '@playwright/test'
import { busyGame, loadSave, looks, open, openMenu, reload, still, test } from './helpers'

const root = (page: Page) => page.locator('html')
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' })
const amount = (page: Page, name: string) =>
  page.evaluate((name) => document.documentElement.style.getPropertyValue(name), name)

test('each theme has options of its own and remembers them', async ({ page }) => {
  await open(page, '/?theme=crt')
  await openMenu(page, 'Look')
  const lines = menu(page).getByRole('switch', { name: 'Scan lines' })
  await expect(lines).toBeChecked()
  await lines.click()
  await expect(root(page)).toHaveAttribute('data-scanlines', 'off')
  await menu(page).getByRole('slider', { name: 'Glow' }).fill('0.2')
  expect(await amount(page, '--theme-glow')).toBe('0.2')

  // Another theme knows nothing of them.
  await menu(page).getByText('Printout').click()
  await expect(root(page)).toHaveAttribute('data-theme', 'book')
  await expect(root(page)).not.toHaveAttribute('data-scanlines')
  expect(await amount(page, '--theme-glow')).toBe('')
  await expect(lines).toBeHidden()
  await menu(page).getByText('Squared').click()
  await expect(root(page)).toHaveAttribute('data-paper', 'squared')

  await reload(page)
  await expect(root(page)).toHaveAttribute('data-scanlines', 'off')
  expect(await amount(page, '--theme-glow')).toBe('0.2')
  await openMenu(page, 'Look')
  await expect(lines).not.toBeChecked()
  await expect(menu(page).getByRole('switch', { name: 'Dark corners' })).toBeChecked()
})

test('every look is offered', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Look')
  const offered = page
    .locator('[name="theme"]')
    .evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value))
  expect(await offered).toEqual([...looks, 'random'])
})

test('chance picks another theme every time the page loads', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Look')
  await menu(page).getByText('Random').click()
  await expect(root(page)).not.toHaveAttribute('data-theme', 'book')
  let before = 'book'
  for (let time = 0; time < 5; time++) {
    const theme = (await root(page).getAttribute('data-theme'))!
    expect(theme).not.toBe(before)
    before = theme
    await reload(page)
    await expect(root(page)).toHaveAttribute('data-theme', /./)
  }
  await openMenu(page, 'Look')
  await expect(menu(page).getByRole('radio', { name: 'Random' })).toBeChecked()

  await menu(page).getByText('Printout').click()
  // Chance may have picked the same theme, so the page itself doesn't tell.
  const choice = () => page.evaluate(() => localStorage.getItem('still-thinking:theme'))
  await expect.poll(choice).toBe('book')
  await reload(page)
  await expect(root(page)).toHaveAttribute('data-theme', 'book')
})

test('options that this version doesn’t know are left alone', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'still-thinking:options:terminal',
      '{"transparency":7,"background":"lava","cursor":"bar","wobble":true}',
    )
  })
  await open(page, '/?theme=terminal')
  await expect(root(page)).toHaveAttribute('data-cursor', 'bar')
  await expect(root(page)).toHaveAttribute('data-background', /moving|still/)
  expect(await amount(page, '--theme-transparency')).toBe('0.4')
  await expect(root(page)).not.toHaveAttribute('data-wobble')
})

test('the page shows while somebody holds a slider that changes it', async ({ page }) => {
  await open(page, '/?theme=terminal')
  await loadSave(page, busyGame())
  await openMenu(page, 'Look')
  const slider = menu(page).getByRole('slider', { name: 'Transparency' })
  await slider.scrollIntoViewIfNeeded()
  await still(page)
  const { x, y, width, height } = (await slider.boundingBox())!
  await page.mouse.move(x + width * 0.4, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width * 0.98, y + height / 2, { steps: 4 })
  const heading = menu(page).getByRole('heading', { name: 'Menu' })
  const seen = () => heading.evaluate((one) => getComputedStyle(one).opacity)
  await expect.poll(seen).toBe('0')
  expect(Number(await amount(page, '--theme-transparency'))).toBeGreaterThan(0.9)
  await expect(slider).toBeVisible()
  await page.mouse.up()
  await expect.poll(seen).toBe('1')
  await expect(root(page)).not.toHaveAttribute('data-trying')
  await expect(menu(page)).toBeVisible()
})

test('nothing moves behind the terminal unless it should', async ({ page }) => {
  await open(page, '/?theme=terminal')
  await openMenu(page, 'Look')
  const wall = page.locator('.wallpaper')
  await expect(wall.locator('canvas, .still')).toHaveCount(1)
  await menu(page).getByText('None', { exact: true }).click()
  await expect(wall.locator('canvas, .still')).toHaveCount(0)
  await menu(page).getByText('Still', { exact: true }).click()
  await expect(wall.locator('canvas, .still')).toHaveCount(1)
})

test.describe('for those who would rather have less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  test('the light stands still until they ask for more', async ({ page }) => {
    await open(page, '/?theme=terminal')
    await expect(root(page)).toHaveAttribute('data-background', 'still')
    await openMenu(page, 'Look')
    await menu(page).getByText('Moving', { exact: true }).click()
    await expect(root(page)).toHaveAttribute('data-background', 'moving')
  })
})

test('a window that closes late doesn’t take the next one with it', async ({ page }) => {
  await open(page)
  await openMenu(page, 'Look')
  // Both in the same moment, before the browser has told anybody that the first is closed.
  await page.evaluate(() => {
    const button = (name: string) =>
      [...document.querySelectorAll('button')].find(
        (one) => (one.ariaLabel ?? one.textContent.trim()) === name,
      )!
    button('Close').click()
    button('Language').click()
  })
  await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  await still(page)
  await expect(page.getByRole('dialog', { name: 'Language' })).toBeVisible()
})

test('a print is as wide as its picture, whatever is written below it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page, '/?theme=film')
  const sheet = page.locator('.sheet.board')
  const { width } = (await sheet.boundingBox())!
  await sheet.getByRole('status').evaluate((words) => (words.textContent = 'words '.repeat(30)))
  expect((await sheet.boundingBox())!.width).toBe(width)
})
