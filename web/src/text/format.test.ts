import { expect, test } from 'vitest'
import { amount, duration, price, times } from './format'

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
