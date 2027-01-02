import { expect } from '@playwright/test'
import { open, still, test } from './helpers'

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
