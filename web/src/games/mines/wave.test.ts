import { describe, expect, it } from 'vitest'
import { spread, type Look } from './wave'

const look = (rows: string[], number = 1): Look => ({
  number,
  width: rows[0]!.length,
  faces: rows.join(''),
})
const covered = look(['.....', '.....'])

describe('spread', () => {
  it('starts at the square that the player touched, and goes as far as the change', () => {
    const wave = spread(covered, look(['0001.', '.....']), 0)!
    expect(wave).toMatchObject({ start: 0 })
    expect(wave.covers.map(({ square }) => square)).toEqual([0, 1, 2, 3])
    expect(wave.reach).toBeCloseTo(3 + 0.71 + 1.5, 1)
  })

  it('starts at a number that opened its neighbours', () => {
    const from = look(['.1...', '.....'])
    expect(spread(from, look(['.11..', '.11..']), 1)).toMatchObject({ start: 1 })
  })

  it('starts in the middle of what a helper did, and takes longer', () => {
    const to = look(['00000', '.....'])
    expect(spread(covered, to)).toMatchObject({ start: 2 })
    // The player's last move was nowhere near.
    expect(spread(covered, look(['...1F', '.....']), 5)).toMatchObject({ start: 3 })
    expect(spread(covered, to)!.duration).toBeGreaterThan(spread(covered, to, 2)!.duration)
  })

  it('covers only what changed, as it was before', () => {
    const wave = spread(look(['01F..', '.....']), look(['0111.', '.....']), 2)!
    expect(wave.covers).toEqual([
      { square: 2, face: 'F' },
      { square: 3, face: '.' },
    ])
    expect(spread(covered, covered, 2)).toBeUndefined()
  })

  it('covers a new board, whatever the old one looked like', () => {
    const old = look(['00...', '.....'])
    const wave = spread(old, look(['00...', '.....'], 2), 0)!
    expect(wave.covers).toEqual([
      { square: 0, face: '.' },
      { square: 1, face: '.' },
    ])
    expect(spread(old, look(['.....', '.....'], 2), 0)).toBeUndefined()
  })

  it('keeps even the largest board from lagging', () => {
    const long = (face: string) => ({ number: 1, width: 1, faces: face.repeat(100) })
    expect(spread(long('.'), long('0'), 0)!.duration).toBe(380)
  })
})
