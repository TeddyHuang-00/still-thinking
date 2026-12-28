import { expect, test } from 'vitest'
import { amount, duration, english, price, setLanguage, times } from './format'
import { notations, numbers } from './notation.svelte'
import zh from './zh'

test('amounts stay short and never round up to a price', () => {
  const cases: [number, string][] = [
    [0, '0'],
    [0.0123, '0.012'],
    [1.999, '1.99'],
    [59.99, '59.9'],
    [249.9, '249'],
    [12_345, '12,345'],
    [1_234_567, '1.23M'],
    [5e12, '5.00T'],
    [1.5e18, '1.50e18'],
  ]
  for (const [value, expected] of cases) expect(amount(value)).toBe(expected)
})

test('prices round up, so they are never lower than they seem', () => {
  const cases: [number, string][] = [
    [1, '1'],
    [20.48, '21'],
    [16_000, '16,000'],
    [384_000, '384K'],
    [1_231_000, '1.24M'],
    [2e6, '2.00M'],
  ]
  for (const [value, expected] of cases) expect(price(value)).toBe(expected)
})

test('multipliers drop needless zeros', () => {
  expect([times(1), times(1.1), times(2.0736), times(1234)]).toEqual(['1', '1.1', '2.07', '1,234'])
})

test('durations show the two largest units', () => {
  const cases: [number, string][] = [
    [0, '0s'],
    [9.2, '10s'],
    [250, '4m 10s'],
    [3600, '1h'],
    [7261, '2h 1m'],
    [90_000, '1d 1h'],
  ]
  for (const [value, expected] of cases) expect(duration(value)).toBe(expected)
})

test('large numbers are written the way the player likes', () => {
  const written = (value: number) => notations.map((notation) => amount(value, notation))
  expect(written(12_345)).toEqual(Array(5).fill('12,345'))
  expect(written(123_456)).toEqual(['123K', '123K', '1.23e5', '123e3', '123K'])
  expect(written(4.56e19)).toEqual(['4.56e19', '45.6\u00a0Qi', '4.56e19', '45.6e18', '45.6ab'])
  // Rounding up may take one more digit.
  expect(written(999_999)).toEqual(['1.00M', '1.00M', '1.00e6', '1.00e6', '1.00M'])
  expect(written(1e63).slice(1)).toEqual(['1.00\u00a0Vg', '1.00e63', '1.00e63', '1.00aq'])
  expect(amount(1e66, 'names')).toBe('1.00e66')
  for (let digits = 5; digits <= 308; digits++) {
    for (const notation of notations)
      expect(amount(10 ** digits, notation)).not.toMatch(/undef|NaN/)
  }

  setLanguage('zh-CN', zh.style)
  expect([1.234e7, 5e12, 4.56e19, 1e48].map((value) => amount(value, 'names'))).toEqual([
    '1230万',
    '5.00兆',
    '4560京',
    '1.00极',
  ])
  setLanguage('en', english)
})

test('prices follow the same wish', () => {
  numbers.choose('letters')
  expect([price(1.231e17), price(12_345)]).toEqual(['124aa', '12,345'])
  numbers.choose('short')
})
