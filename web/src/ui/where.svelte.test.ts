import { expect, test } from 'vitest'
import { seenFrom } from './where.svelte'

const box = (left: number, top: number, width = 100, height = 20) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
})

test('things are where they look to be', () => {
  const note = box(200, 200)
  expect(seenFrom(note, box(200, 100))).toBe('above')
  expect(seenFrom(note, box(150, 300, 400))).toBe('below')
  expect(seenFrom(note, box(0, 200))).toBe('left')
  expect(seenFrom(note, box(400, 200))).toBe('right')
  // Another column goes before another row.
  expect(seenFrom(note, box(0, 900))).toBe('left')
  expect(seenFrom(note, box(300, 0))).toBe('right')
})

test('nothing is said about what isn’t there', () => {
  const note = box(200, 200)
  expect(seenFrom(note)).toBe('near')
  expect(seenFrom(note, box(0, 0, 0, 0))).toBe('near')
  expect(seenFrom(note, box(210, 205))).toBe('near')
})
