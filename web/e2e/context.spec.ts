import { expect } from '@playwright/test'
import { open, openMenu, still, test } from './helpers'

test('the host keeps moving after the browser restores its graphics context', async ({
  page,
  browserName,
}) => {
  test.skip(browserName === 'firefox', 'Only the portrait is available in headless Firefox')
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, '/?theme=stream')
  const canvas = page.locator('aside .actor canvas')
  const context = await canvas.evaluateHandle((element: HTMLCanvasElement) => {
    const gl = element.getContext('webgl2')!
    const loss = gl.getExtension('WEBGL_lose_context')!
    const clear = gl.clear.bind(gl)
    let frames = 0
    gl.clear = (mask) => {
      frames++
      clear(mask)
    }
    return { loss, frames: () => frames }
  })
  await context.evaluate(({ loss }) => loss.loseContext())
  await expect(page.locator('aside .actor img')).toBeVisible()
  await still(page)
  await context.evaluate(({ loss }) => loss.restoreContext())
  await expect(canvas).toBeVisible()
  // Putting the canvas back draws once even with a stopped animation loop.
  const frames = () => context.evaluate(({ frames }) => frames())
  await expect.poll(frames).toBeGreaterThan((await frames()) + 2)
})

test('a host without WebGL can start telling the story after a livestream', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('still-thinking:options:novel', JSON.stringify({ host: 'whale' }))
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
      return kind.startsWith('webgl') ? null : original.call(this, kind)
    } as typeof original
  })
  await open(page, '/?theme=stream')
  await expect(page.locator('aside .actor img')).toBeVisible()
  await openMenu(page, 'Look')
  await page.getByRole('radio', { name: 'Visual novel', exact: true }).check({ force: true })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'novel')
  await page.getByRole('button', { name: 'Close' }).click()
  const more = page.getByRole('button', { name: 'Go on' })
  await expect(more).toBeEnabled()
  const rest = page.locator('aside .words .rest')
  await expect(rest).toBeEmpty()
  await page.evaluate(() => window.halt(true))
  await more.click()
  await expect(rest).not.toBeEmpty()
  const line = await page.locator('aside .words').textContent()
  await more.click()
  await expect(rest).toBeEmpty()
  await expect(page.locator('aside .words')).toHaveText(line!)
})
