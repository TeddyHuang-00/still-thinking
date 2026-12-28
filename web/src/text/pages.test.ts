import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { languages, tagOf, type Language } from './speech.svelte'

const web = new URL('../../', import.meta.url)
const { pages }: { pages: () => Promise<[path: string, content: string][]> } = await import(
  new URL('scripts/pages.mjs', web).href
)

test('the pages are those that the script writes', async () => {
  for (const [path, content] of await pages()) {
    expect(readFileSync(new URL(path, web), 'utf8'), path).toBe(content)
  }
})

test.each(Object.keys(languages) as Language[])('%s has a page', async (language) => {
  const { default: text } = await import(`./${language}/index.ts`)
  const path = `${language === 'en' ? '' : `${language}/`}index.html`
  const page = readFileSync(new URL(path, web), 'utf8')
  expect(page).toContain(`<html lang="${tagOf(language)}">`)
  expect(page).toContain(`<title>${text.title} - ${text.kind}</title>`)
  expect(page).not.toContain('{{')
})
