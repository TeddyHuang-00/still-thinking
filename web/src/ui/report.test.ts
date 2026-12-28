import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { linkOf, wordsLinkOf } from './report'

const report = { page: 'Hanoi', version: 'c0ffee'.repeat(7), setup: 'en', save: 'eJy_-' }

/** Whether a link leads to a form, and fills in fields that it has. */
function filled(href: string, template: string, fields: object) {
  const { pathname, searchParams } = new URL(href)
  expect(pathname).toBe('/TeddyHuang-00/still-thinking/issues/new')
  expect(searchParams.get('template')).toBe(template)
  const form = readFileSync(
    new URL(`../../../.github/ISSUE_TEMPLATE/${template}`, import.meta.url),
    'utf8',
  )
  for (const [name, value] of Object.entries(fields)) {
    expect(searchParams.get(name)).toBe(value)
    expect(form).toContain(`id: ${name}\n`)
  }
}

test('a report fills in the form', () => {
  const { href, short } = linkOf(report)
  expect(short).toBe(true)
  filled(href, 'problem.yml', report)
})

test('so does a wish for better words', () => {
  const about = { language: '简体中文 (zh-CN)', page: 'Hanoi', version: report.version }
  filled(wordsLinkOf(about), 'words.yml', about)
})

test('a save that is too long for a link is left out', () => {
  const { href, short } = linkOf({ ...report, save: 'x'.repeat(9000) })
  expect(short).toBe(false)
  expect(href.length).toBeLessThan(400)
})
