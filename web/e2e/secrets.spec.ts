import { expect, type Page } from '@playwright/test'
import { busyGame, loadSave, open, test } from './helpers'

/** Opens a game in one of the looks, with room to see what lies behind it. */
async function enter(page: Page, theme: string) {
  await page.addInitScript((theme) => localStorage.setItem('still-thinking:theme', theme), theme)
  await open(page)
  await loadSave(page, busyGame())
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
}

/** Waits for a sticker, which may have to wait for others. */
const sticker = (page: Page, name: string) =>
  expect(page.locator('.note strong', { hasText: name })).toBeVisible({ timeout: 20_000 })

const middle = async (page: Page, selector: string, along = 0.5) => {
  const { x, y, width } = (await page.locator(selector).boundingBox())!
  return [x + width * along, y + width / 2] as const
}

test('trying another look brings a sticker that says there is more', async ({ page }) => {
  await open(page, '/?theme=research')
  await sticker(page, 'New look, who’s this?')
})

test('reviewers give in when they are asked for long enough', async ({ page }) => {
  await enter(page, 'research')
  const verdict = page.locator('footer button')
  await expect(verdict).toHaveText('Under review.')
  for (let at = 0; at < 6; at++) await verdict.click()
  await expect(verdict).toHaveText('Accepted as a poster.')
  await sticker(page, 'Reviewer 2')
})

test('lines of the editor can be marked', async ({ page }) => {
  await enter(page, 'editor')
  const line = page.locator('.rulers .row').nth(2)
  await line.click()
  await expect(line).toHaveAttribute('data-stop')
  await sticker(page, 'Heisenbug')
  await line.click()
  await expect(line).not.toHaveAttribute('data-stop')
})

test('marbles roll off the table and come back', async ({ page }) => {
  await enter(page, 'toybox')
  await expect(page.locator('.bots')).not.toBeEmpty()
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  for (const colour of ['amber', 'green', 'blue']) {
    await page.mouse.click(...(await middle(page, `.marble.${colour}`, 0.3)))
    await expect(page.locator(`.marble.${colour}`)).toHaveClass(/gone/)
  }
  await sticker(page, 'Lost my marbles')
  await expect(page.locator('.marble.gone')).toHaveCount(0, { timeout: 10_000 })
})

test('a camera takes a picture that develops', async ({ page }) => {
  await enter(page, 'film')
  await expect(page.locator('.bots')).not.toBeEmpty()
  await page.locator('.camera').scrollIntoViewIfNeeded()
  await page.mouse.click(...(await middle(page, '.camera')))
  await expect(page.locator('.instant')).toBeInViewport()
  await sticker(page, 'Say cheese')
})

test('a bee follows from flower to flower', async ({ page }) => {
  await enter(page, 'garden')
  /** The flowers that no sheet covers. */
  const visible = () => {
    scrollTo(0, document.body.scrollHeight)
    return [...document.querySelectorAll('.flower')]
      .map((flower) => flower.getBoundingClientRect())
      .map(({ x, y, width }) => [x + width / 2, y + width / 2, width] as const)
      .filter(
        ([x, y, width]) =>
          width > 0 && !document.elementFromPoint(x, y)?.closest('.sheet, nav, header, .place'),
      )
  }
  await expect.poll(async () => (await page.evaluate(visible)).length).toBeGreaterThan(1)
  for (let at = 0; at < 5; at++) {
    // The page may still grow, and then they are somewhere else.
    await expect(async () => {
      const heads = await page.evaluate(visible)
      const [x, y] = heads[at % heads.length]!
      await page.mouse.click(x, y)
      await expect(page.locator('.bee')).toBeVisible({ timeout: 1000 })
    }).toPass()
  }
  await sticker(page, 'Busy bee')
})

test('a microphone stays on when the picture is gone', async ({ page }) => {
  await enter(page, 'stream')
  // Small screens have it in the large view.
  const badge = page.locator('.title button')
  if (!(await badge.isVisible())) await page.locator('.zoom').click()
  await expect(page.locator('.words p')).toBeVisible()
  await badge.click()
  await expect(badge).toHaveText('Off air')
  await expect(page.locator('.card').getByText('Please stand by')).toBeVisible()
  await expect(page.locator('.words p')).toContainText('Off? I knew it at once.')
  await sticker(page, 'Hot mic')
  // It comes back by itself, as if nothing had happened.
  await expect(badge).toHaveText('Live', { timeout: 12_000 })
  await expect(page.locator('.card')).toHaveCount(0)
  await badge.click()
  await badge.click()
  await expect(badge).toHaveText('Live')
})

test('saying nothing is an answer, too', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page, 'novel')
  const answers = page.locator('.answers button')
  await expect(async () => {
    if ((await answers.count()) === 0)
      await page.getByRole('button', { name: 'Go on' }).click({ timeout: 1000 })
    expect(await answers.count()).toBeGreaterThan(0)
  }).toPass()
  await expect(page.locator('.says .words')).toContainText('Are you still thinking?')
  await expect(answers).toHaveCount(3, { timeout: 12_000 })
  await answers.last().click()
  await expect(answers).toHaveCount(0)
  await sticker(page, 'The third option')
})

test('a printed game is nothing but the board', async ({ page }) => {
  await enter(page, 'book')
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')))
  await sticker(page, 'PC LOAD LETTER')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-cell]').first()).toBeVisible()
  await expect(page.locator('.shop')).toBeHidden()
  await expect(page.getByRole('navigation')).toBeHidden()
})
