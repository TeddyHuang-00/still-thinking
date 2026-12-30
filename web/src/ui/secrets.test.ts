import { expect, test, vi } from 'vitest'

vi.mock('../engine/client.svelte', () => ({ engine: { onact: [] } }))
vi.mock('../themes/appearance.svelte', () => ({ appearance: {} }))
const { entered, gesture } = await import('./secrets')

test('codes are noticed at the end of whatever was typed', () => {
  const up = 'arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright'
  expect(entered(`${up} b a`.split(' '))).toEqual(['konami'])
  expect(entered(`${up} a b`.split(' '))).toEqual([])
  expect(entered(`${up} tap tap`.split(' '))).toEqual(['konami'])
  expect(entered(['x', ':', 'q'])).toEqual(['quitVim'])
  expect(entered([])).toEqual([])
})

test('fingers can do what the arrow keys do', () => {
  expect(gesture(3, -5)).toBe('tap')
  expect(gesture(10, -80)).toBe('arrowup')
  expect(gesture(-10, 80)).toBe('arrowdown')
  expect(gesture(-90, 30)).toBe('arrowleft')
  expect(gesture(90, 30)).toBe('arrowright')
})
