/**
 * What tests in browsers must not do, because then it would depend on the machine whether
 * they pass. The way to do it is behind each rule. `world.ts` has more about that.
 */
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const rules: [forbidden: RegExp, instead: string][] = [
  [/waitForTimeout|Promise.*setTimeout/, 'let time pass with `pass`'],
  [/networkidle|waitForLoadState/, 'wait for `calm`'],
  [/toPass\(/, 'wait for `calm` or `still`, and look once'],
  [/\btimeout\b|test\.slow/, 'whatever takes longer is no failure'],
  [/page\.clock/, 'there is a clock already, see `pass`'],
  [/test\.(only|fixme|fail)\b/, 'every test counts'],
  [/test\.skip\(\s*(async|await|\(await)/, 'whether a test runs must not depend on the page'],
  [/import \{[^}]*\btest\b[^}]*\} from '@playwright\/test'/, 'use the one in `helpers.ts`'],
]

const files = globSync('*.spec.ts', { cwd: import.meta.dirname })

test('there are tests in browsers', () => {
  expect(files.length).toBeGreaterThan(30)
})

test.each(files)('%s leaves nothing to chance', (file) => {
  const lines = readFileSync(join(import.meta.dirname, file), 'utf8').split('\n')
  const broken = rules.flatMap(([forbidden, instead]) =>
    lines.filter((line) => forbidden.test(line)).map((line) => `${line.trim()} → ${instead}`),
  )
  expect(broken).toEqual([])
})
