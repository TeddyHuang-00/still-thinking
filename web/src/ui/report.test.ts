import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { linkOf } from './report'

const report = { page: 'Hanoi', version: 'c0ffee'.repeat(7), setup: 'en', save: 'eJy_-' }

test('a report fills in the form', () => {
  const { href, short } = linkOf(report)
  const { pathname, searchParams } = new URL(href)
  expect(short).toBe(true)
  expect(pathname).toBe('/TeddyHuang-00/still-thinking/issues/new')
  const form = readFileSync(
    new URL('../../../.github/ISSUE_TEMPLATE/problem.yml', import.meta.url),
    'utf8',
  )
  for (const [name, value] of Object.entries(report)) {
    expect(searchParams.get(name)).toBe(value)
    expect(form).toContain(`id: ${name}\n`)
  }
})

test('a save that is too long for a link is left out', () => {
  const { href, short } = linkOf({ ...report, save: 'x'.repeat(9000) })
  expect(short).toBe(false)
  expect(href.length).toBeLessThan(400)
})
