import { expect, test, vi } from 'vitest'

vi.mock('../engine/client.svelte', () => ({ engine: { onact: [] } }))
vi.mock('../themes/appearance.svelte', () => ({ appearance: {} }))
const { entered } = await import('./secrets')

test('codes are noticed at the end of whatever was typed', () => {
  const up = 'arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright'
  expect(entered(`${up} b a`.split(' '))).toEqual(['konami'])
  expect(entered(`${up} a b`.split(' '))).toEqual([])
  expect(entered(['x', ':', 'q'])).toEqual(['quitVim'])
  expect(entered([])).toEqual([])
})
