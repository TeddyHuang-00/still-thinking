import { expect, type Page } from '@playwright/test'
import {
  busyGame,
  calm,
  cell,
  loadSave,
  NOW,
  open,
  pass,
  still,
  stock,
  test,
  visit,
} from './helpers'
import bunny from '../src/cast/lines/de/bunny'

const host = (page: Page, name = 'Whale') => page.getByRole('complementary', { name })
const words = (page: Page) => page.locator('aside .words')
/** Firefox has nothing to draw with where there is no screen, so a picture stands in. */
const cannotDraw = () => test.info().project.name === 'firefox'
const picture = '.actor canvas, .actor img'

async function enter(page: Page, save = busyGame({ stock: { alloy: 0 } })) {
  await open(page, '/?theme=stream')
  await loadSave(page, save)
}

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.getByRole('group', { name: 'Menu' }).getByRole('button', { name: 'Look' }).click()
  // The input itself is hidden behind its picture.
  await page.getByRole('radio', { name, exact: true }).check({ force: true })
  await page.getByRole('button', { name: 'Close' }).click()
}

test('a host is there and reacts to being poked', async ({ page }) => {
  await enter(page)
  await expect(host(page).locator(picture).first()).toBeVisible()
  await expect(words(page)).not.toBeEmpty()
  const before = await words(page).textContent()
  await host(page).getByRole('button', { name: 'Poke: Whale' }).click()
  await expect(words(page)).not.toHaveText(before!)
})

test('on phones there is room for a wave, a long line and the button', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await enter(page)
  await expect(words(page).locator('p')).toBeVisible()
  await still(page)
  const place = async (selector: string) => (await page.locator(`aside ${selector}`).boundingBox())!
  const [poke, said, zoom] = [await place('.poke'), await place('.words p'), await place('.zoom')]
  expect(poke.x + poke.width).toBeLessThan(zoom.x)
  // The hand reaches a little past the face, a picture height from the left.
  expect(said.x).toBeGreaterThan(poke.x + poke.height)
  expect(said.x + said.width).toBeLessThan(zoom.x)

  // Even Bunny's long German words fit, with room for the shadow below.
  const bubble = words(page).locator('p')
  const tallest = await bubble.evaluate((bubble, lines) => {
    bubble.setAttribute('lang', 'de')
    let height = 0
    for (const [, line] of lines) {
      bubble.textContent = line
      height = Math.max(height, bubble.getBoundingClientRect().height)
    }
    return height
  }, Object.values(bunny).flat())
  expect(tallest + 12).toBeLessThanOrEqual(poke.height)
})

test('the menu has the faces of all hosts before it opens', async ({ page }) => {
  const icons = new Set<string>()
  page.on('requestfinished', (request) => {
    if (/\/icon-.*\.avif$/.test(request.url())) icons.add(request.url())
  })
  await enter(page)
  await calm(page)
  expect(icons.size).toBe(16)
})

test('the host can be enlarged while the game goes on', async ({ page }) => {
  await enter(page)
  const zoom = page.getByRole('button', { name: 'Enlarge host' })
  await zoom.click()
  const large = page.getByRole('dialog', { name: 'Whale' })
  await expect(large.locator(picture).first()).toBeVisible()
  // There is only one of them, wherever they are.
  await expect(page.locator('.actor')).toHaveCount(1)
  const amount = large.locator('[data-stock="alloy"]')
  const before = await amount.textContent()
  await pass(page, 10)
  await expect(amount).not.toHaveText(before!)

  await page.keyboard.press('Escape')
  await expect(large).toBeHidden()
  await expect(zoom).toBeFocused()
  await expect(host(page).locator(picture).first()).toBeVisible()
})

test('the host is still there if the large view closes right before a frame', async ({ page }) => {
  test.skip(cannotDraw(), 'there is only a drawing')
  await enter(page)
  await page.getByRole('button', { name: 'Enlarge host' }).click()
  const large = page.getByRole('dialog', { name: 'Whale' })
  await expect(large.locator('.actor canvas')).toBeVisible()
  await still(page)
  await page.evaluate(() => window.halt(true))
  await page.evaluate(async () => {
    const before = window.frame()
    window.halt(false)
    await before
    // It is hidden at once, and the page only hears of it after this frame.
    document.querySelector<HTMLDialogElement>('dialog[open]')!.close()
    dispatchEvent(new PointerEvent('pointermove', { clientX: 300, clientY: 300 }))
  })
  await expect(large).toBeHidden()
  await expect(host(page).locator('.actor canvas')).toBeVisible()
  await pass(page, 1)
  await page.evaluate(() => window.halt(true))
  // A picture that the graphics chip has drawn can only be read in the same frame.
  const there = await page.evaluate(async () => {
    window.halt(false)
    await window.frame()
    const canvas = document.querySelector<HTMLCanvasElement>('.actor canvas')!
    const { width, height } = canvas
    const copy = new OffscreenCanvas(width, height).getContext('2d')!
    copy.drawImage(canvas, 0, 0)
    const { data } = copy.getImageData(Math.round(width / 2), 0, 1, height)
    return data.filter((value, index) => index % 4 === 3 && value > 200).length / height
  })
  expect(there).toBeGreaterThan(0.5)
})

test('another host brings other colours, and stays', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('still-thinking:theme', 'stream'))
  await enter(page)
  const colour = () =>
    page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--host'))
  await expect(host(page)).toBeVisible()
  const before = await colour()
  await choose(page, 'Claudia')
  await expect(host(page, 'Claudia')).toBeVisible()
  expect(await colour()).not.toBe(before)
  await expect(words(page)).not.toBeEmpty()
  await visit(page, '/')
  await expect(host(page, 'Claudia').locator(picture).first()).toBeVisible()
})

test('the colours of a host are gone in other themes', async ({ page }) => {
  await enter(page)
  await expect(host(page)).toBeVisible()
  await choose(page, 'Garden')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'garden')
  await expect(page.locator('.actor')).toHaveCount(0)
  const own = await page.evaluate(() => document.documentElement.style.getPropertyValue('--host'))
  expect(own).toBe('')
})

test('gifts are seen in the chat', async ({ page }) => {
  await enter(page, busyGame({ stock: { ore: 1e6 } }))
  const gift = page.getByRole('main').getByRole('button', { name: /^Purer quartz/ })
  await gift.click()
  await expect(page.locator('aside li.gift', { hasText: 'Purer quartz' })).toBeVisible()
})

test('what the player does to the host is seen in the chat', async ({ page }) => {
  await enter(page)
  await page.getByRole('button', { name: 'Nice one', exact: true }).click()
  const mine = page.locator('aside li', { has: page.getByText('You', { exact: true }) })
  await expect(mine).toHaveCount(1)
  await expect(mine).toContainText('Nice one')
})

test('the bot chat labels the team count and lets the player ask for an opinion', async ({
  page,
}) => {
  await open(page, '/?theme=stream')
  const chat = page.locator('aside .window.chat')
  await expect(chat.getByText('Bot chat')).toBeVisible()
  await expect(chat.getByText('Team of 1', { exact: true })).toBeVisible()
  await chat.getByRole('button', { name: 'Thoughts?' }).click()
  const mine = chat.locator('li', { has: page.getByText('You', { exact: true }) })
  await expect(mine).toContainText('Thoughts?')
})

test('viewers talk to each other while nothing happens', async ({ page }) => {
  await enter(page)
  // The greeting is over by then.
  await pass(page, 15)
  const said = page.locator('aside .messages li', { has: page.locator('b:not(.times)') })
  const newest = () => said.evaluateAll((all) => Number((all.at(-1) as HTMLElement).dataset.id))
  const before = await newest()
  await pass(page, 45)
  const later = await said.evaluateAll(
    (all, before) => all.filter((one) => Number((one as HTMLElement).dataset.id) > before).length,
    before,
  )
  expect(later).toBeGreaterThan(2)
})

test('the host greets whoever comes back', async ({ page }) => {
  await open(page, '/?theme=stream')
  await loadSave(page, busyGame({ clock: NOW - 30 * 3600 * 1000 }))
  const report = page.getByRole('dialog', { name: 'While you were away' })
  await expect(report.locator(picture).first()).toBeVisible()
  await expect(report.locator('.words')).not.toBeEmpty()
  await report.getByRole('button', { name: 'Carry on' }).click()
  await expect(host(page).locator(picture).first()).toBeVisible()
})

test('a drawing has to do where there is no graphics chip', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
      return kind.startsWith('webgl') ? null : original.call(this, kind)
    } as typeof original
  })
  await enter(page)
  const drawing = host(page).locator('.actor img')
  await expect(drawing).toBeVisible()
  await expect(words(page)).not.toBeEmpty()
  // On a phone, the words are beside the face.
  await page.setViewportSize({ width: 390, height: 800 })
  await still(page)
  const face = (await drawing.boundingBox())!
  const said = (await words(page).locator('p').boundingBox())!
  expect(face.x + face.width / 2).toBeLessThan(said.x)
})

test('the game goes on if the host is held up', async ({ page }) => {
  await page.route(/atlas|rig|still/, (route) => route.abort())
  await enter(page)
  await expect(cell(page, 0)).toBeVisible()
  const before = await stock(page, 'alloy').textContent()
  await pass(page, 10)
  await expect(stock(page, 'alloy')).not.toHaveText(before!)
})

test('those who want less motion get all of the words at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await enter(page)
  await expect(words(page)).not.toBeEmpty()
  await expect(words(page).locator('.rest')).toBeEmpty()
  const moving = () =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === 'running').length,
    )
  await still(page)
  expect(await moving()).toBe(0)
})

test('the host goes on moving after a change of language', async ({ page }) => {
  test.skip(cannotDraw(), 'there is only a drawing')
  // A busy browser may tell late that somebody was gone and is back, and both at once.
  await page.addInitScript(() => {
    const Real = IntersectionObserver
    window.IntersectionObserver = class extends Real {
      constructor(tell: IntersectionObserverCallback) {
        super((entries) => {
          const gone = { target: entries[0]!.target, isIntersecting: false }
          setTimeout(() => tell([gone as IntersectionObserverEntry, ...entries], this))
        })
      }
    }
  })
  await enter(page)
  await expect(page.locator('aside .actor canvas')).toBeVisible()
  const rest = words(page).locator('.rest')
  const speaks = async () => {
    await still(page)
    await page.evaluate(() => window.halt(true))
    await page.locator('aside button.poke').click()
    // Whoever moves says one word after another, and not all of them at once.
    await expect(rest).not.toBeEmpty()
    await page.evaluate(() => window.halt(false))
    await expect(rest).toBeEmpty()
  }
  await speaks()
  await page.getByRole('button', { name: 'Language', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '简体中文' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', /^zh/)
  await speaks()
})

test('the host stays where it is at the end of the page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await enter(page)
  await still(page)
  const top = () => host(page).evaluate((column) => Math.round(column.getBoundingClientRect().top))
  await page.evaluate(() => scrollTo({ top: 200, behavior: 'instant' }))
  const before = await top()
  await page.evaluate(() => scrollTo({ top: 1e6, behavior: 'instant' }))
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(200)
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1)
})

for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
  test(`there is room for the chat in a low window, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 640 })
    await enter(page)
    await visit(page, `${path}?theme=stream`)
    const chat = page.locator('aside .window.chat')
    await expect(chat).toBeVisible()
    await still(page)
    const room = await chat.evaluate((window) => {
      const box = (inside: string) => window.querySelector(inside)!.getBoundingClientRect()
      const buttons = [...window.querySelectorAll('.reactions button')]
      return {
        messages: box('.messages').height,
        below: window.getBoundingClientRect().bottom - box('.reactions').bottom,
        lines: new Set(buttons.map((button) => button.getBoundingClientRect().top)).size,
        wide: buttons.filter((button) => button.scrollWidth > button.clientWidth).length,
      }
    })
    // Two of them, at least
    expect(room.messages).toBeGreaterThan(72)
    expect(room.below).toBeGreaterThan(0)
    expect(room.lines).toBe(1)
    expect(room.wide).toBe(0)
  })

for (const path of ['/', '/zh/', '/ja/', '/ko/', '/es/', '/de/', '/fr/'])
  test(`the name of a game has room beside its number, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await enter(page)
    await visit(page, `${path}?theme=stream`)
    const name = page.locator('main h2').first()
    await expect(name).toBeVisible()
    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await still(page)
      const ends = await name.evaluate((heading) => {
        const range = document.createRange()
        range.selectNodeContents(heading)
        const box = heading.getBoundingClientRect()
        const place = heading.closest('.bar')!.querySelector('.place')!.getBoundingClientRect()
        return {
          name: box.right,
          place: place.left,
          cut: range.getBoundingClientRect().right - box.right,
        }
      })
      expect(ends.name, `${width}`).toBeLessThanOrEqual(ends.place)
      if (width >= 360) expect(ends.cut, `${width}`).toBeLessThanOrEqual(1)
    }
  })
