import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  loadSave,
  open,
  openMenu,
  pack,
  pass,
  sample,
  still,
  test,
} from './helpers'

/** Opens a game in one of the looks, with room to see what lies behind it. */
async function enter(page: Page, theme: string) {
  await page.addInitScript((theme) => localStorage.setItem('still-thinking:theme', theme), theme)
  await open(page)
  // Until the sticker for another look has been announced.
  await pass(page, 6)
  await loadSave(page, busyGame())
  await still(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
}

/** Waits for a sticker, which may have to wait for others. */
async function sticker(page: Page, name: string) {
  const note = page.locator('.note strong', { hasText: name })
  await calm(page)
  for (let others = 0; others < 5 && (await note.count()) === 0; others++) await pass(page, 5)
  await expect(note).toBeVisible()
}

const middle = async (page: Page, selector: string, along = 0.5) => {
  const { x, y, width } = (await page.locator(selector).boundingBox())!
  return [x + width * along, y + width / 2] as const
}

test('only choosing the Vim preset earns its secret, even for an imported Vim layout', async ({
  page,
}) => {
  const save = sample('-new')
  save.game.feats.got.push('reskin')
  save.game.controls.bindings = [
    ['alt.left', 'h'],
    ['alt.down', 'j'],
    ['alt.up', 'k'],
    ['alt.right', 'l'],
    ['mergeHammer', 'b'],
    ['lifeMemory', 'r'],
  ]
  await open(page, '/', { save: pack(save) })
  const log = page.getByRole('button', { name: 'Log', exact: true })
  await log.click()
  const stamp = page.locator('[data-feat="vimMode"]')
  await expect(stamp).toContainText('???')
  await page.keyboard.press('Escape')
  await openMenu(page, 'Keys')
  const preset = page.getByRole('button', { name: 'Vim', exact: true })
  await expect(preset).toHaveAttribute('aria-pressed', 'true')
  await preset.click()
  await page.keyboard.press('Escape')
  const name = 'Best Random String Generator of All Time'
  await sticker(page, name)
  await log.click()
  await expect(stamp).toHaveClass(/has/)
  await expect(stamp).toContainText(name)
  await stamp.click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('hhhhhh')
  await expect(page.locator('[data-feat="quitVim"]')).toContainText('???')
})

test('trying another look brings a sticker that says there is more', async ({ page }) => {
  await page.goto('/?theme=research')
  await expect(page.locator('main h2').first()).toBeVisible()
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
    await still(page)
    await page.mouse.click(...(await middle(page, `.marble.${colour}`, 0.3)))
    await expect(page.locator(`.marble.${colour}`)).toHaveClass(/gone/)
  }
  await sticker(page, 'Lost my marbles')
  await pass(page, 6)
  await expect(page.locator('.marble')).toHaveCount(3)
  await expect(page.locator('.marble.gone')).toHaveCount(0)
})

test('a camera takes a picture that develops', async ({ page }) => {
  await enter(page, 'film')
  await expect(page.locator('.bots')).not.toBeEmpty()
  await page.locator('.camera').scrollIntoViewIfNeeded()
  await still(page)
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
  const heads = await page.evaluate(visible)
  expect(heads.length).toBeGreaterThan(1)
  for (let at = 0; at < 5; at++) {
    const [x, y] = heads[at % heads.length]!
    await page.mouse.click(x, y)
    await still(page)
    const { x: left, y: top, width, height } = (await page.locator('.bee').boundingBox())!
    expect(Math.hypot(left + width / 2 - x, top + height / 2 - y), 'it is there').toBeLessThan(40)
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
  await pass(page, 9)
  await expect(badge).toHaveText('Live')
  await expect(page.locator('.card')).toHaveCount(0)
  await badge.click()
  await badge.click()
  await expect(badge).toHaveText('Live')
})

test('saying nothing is an answer, too', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page, 'novel')
  const answers = page.locator('.answers button')
  for (let taps = 0; taps < 40 && (await answers.count()) === 0; taps++) {
    await page.getByRole('button', { name: 'Go on' }).click()
    await calm(page)
  }
  await expect(answers).toHaveCount(2)
  await expect(page.locator('.says .words')).toContainText('Are you still thinking?')
  await pass(page, 9)
  await expect(answers).toHaveCount(3)
  await answers.last().click()
  await expect(answers).toHaveCount(0)
  await sticker(page, 'The third option')
})

test('a printed game is nothing but the board', async ({ page }) => {
  await enter(page, 'book')
  await expect(page.locator('.shop')).toBeVisible()
  await expect(page.getByRole('navigation')).toBeVisible()
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')))
  await sticker(page, 'PC LOAD LETTER')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-cell]').first()).toBeVisible()
  await expect(page.locator('.shop')).toBeHidden()
  await expect(page.getByRole('navigation')).toBeHidden()
})
