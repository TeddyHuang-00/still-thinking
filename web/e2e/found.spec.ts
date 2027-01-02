import { expect } from '@playwright/test'
import { calm, cell, open, test } from './helpers'

const SITE = 'https://teddyhuang.is-a.dev/still-thinking/'
const pages = [
  { path: '/', heading: 'Still Thinking', dig: 'Dig' },
  { path: '/zh/', heading: '思考中', dig: '挖开' },
  { path: '/ja/', heading: '考え中', dig: '掘る' },
  { path: '/ko/', heading: '생각 중', dig: '파기' },
  { path: '/es/', heading: 'Still Thinking', dig: 'Excavar' },
  { path: '/de/', heading: 'Still Thinking', dig: 'Graben' },
  { path: '/fr/', heading: 'Still Thinking', dig: 'Creuser' },
  { path: '/ru/', heading: 'Всё ещё думает', dig: 'Копать' },
].map((page) => ({
  ...page,
  address: SITE + page.path.slice(1),
  picture: page.path === '/' ? 'preview.png' : `preview-${page.path.slice(1, 3)}.png`,
}))

for (const { path, address, picture, heading, dig } of pages) {
  test(`${path} tells other sites and search engines what it is`, async ({ page, request }) => {
    const source = await (await request.get(path)).text()
    const title = /<title>(.*)<\/title>/.exec(source)![1]!
    await open(page, path)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading)
    await expect(page.getByText(dig, { exact: true }).first()).toBeVisible()
    // Search engines look at the page once it runs, too.
    await expect(page).toHaveTitle(title)

    const content = (name: string) =>
      page.locator(`meta[property="${name}"], meta[name="${name}"]`).getAttribute('content')
    const link = (rel: string) =>
      page
        .locator(`link${rel}`)
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
    expect(await content('og:title')).toBe(title)
    expect((await content('description'))!.length).toBeLessThan(160)
    expect(await link('[rel=canonical]')).toEqual([address])
    expect(await content('og:url')).toBe(address)
    // Every page has to name all of them, or none counts.
    expect(await link('[rel=alternate]')).toEqual([...pages.map(({ address }) => address), SITE])

    expect(await content('og:image')).toBe(SITE + picture)
    const image = await (await request.get(`/${picture}`)).body()
    // Where a PNG keeps its size.
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1200, 630])

    const facts = await page.locator('script[type="application/ld+json"]').textContent()
    expect(JSON.parse(facts!)).toMatchObject({ url: address, image: SITE + picture })
  })
}

test('the sitemap lists all pages', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const listed = Array.from(sitemap.matchAll(/<loc>(.*)<\/loc>/g), ([, address]) => address)
  expect(listed).toEqual(pages.map(({ address }) => address))
})

test('the Chinese page has the same game as the English one', async ({ page }) => {
  await open(page)
  await cell(page, 27).click()
  await expect(cell(page, 27)).toHaveAccessibleName(/clear/)
  await calm(page)
  const known = await page.locator('[data-cell][aria-label*="clear"]').count()
  expect(known).toBeGreaterThan(0)
  await open(page, '/zh/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await expect(page.locator('[data-cell][aria-label*="空"]')).toHaveCount(known)
})
