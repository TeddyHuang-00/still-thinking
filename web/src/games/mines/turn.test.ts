import { describe, expect, it } from 'vitest'
import { isTurned } from './turn'

const expert = [16, 30] as const

describe('isTurned', () => {
  it('lays tall boards on their side where that makes the squares larger', () => {
    expect(isTurned(...expert, { width: 900, height: 700 })).toBe(true)
    expect(isTurned(8, 8, { width: 900, height: 700 })).toBe(false)
  })

  it('keeps them upright where a column is narrow', () => {
    expect(isTurned(...expert, { width: 600, height: 700 })).toBe(false)
  })

  it('never makes squares too small for a finger, even on a short phone', () => {
    expect(isTurned(...expert, { width: 360, height: 280 })).toBe(false)
  })
})
