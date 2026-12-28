import { afterEach, expect, test, vi } from 'vitest'
import { ahead } from './ahead'

afterEach(() => vi.unstubAllGlobals())

const file = (size: number) =>
  new Response(new Uint8Array(size), { headers: { 'content-length': String(size) } })

test('tells how much has arrived of all files together', async () => {
  const sizes: Record<string, number> = { a: 300, b: 100 }
  vi.stubGlobal('fetch', async (name: string) => file(sizes[name]!))
  const shares: number[] = []
  await ahead(['a', 'data:font/woff2;base64,AAAA', 'b'], (share) => shares.push(share))
  expect(shares).toEqual([...shares].sort((one, other) => one - other))
  expect(shares.at(-1)).toBe(1)
})

test('says so if a file is missing', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
  await expect(ahead(['a'], () => {})).rejects.toThrow('missing')
})
