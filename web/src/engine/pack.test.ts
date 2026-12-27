import { expect, test } from 'vitest'
import { pack, unpack } from './pack'

const save = JSON.stringify({ version: 1, game: { name: '沙子', rows: Array(500).fill('#..#') } })

test('a save survives being packed, in letters that links leave alone', async () => {
  const code = await pack(save)
  expect(await unpack(code)).toBe(save)
  expect(await unpack(` ${code.slice(0, 20)}\n${code.slice(20)} `)).toBe(save)
  expect(code).toMatch(/^[\w-]+$/)
  expect(code.length).toBeLessThan(save.length / 5)
})

test('other text is told from a save that is damaged', async () => {
  const code = await pack(save)
  await expect(unpack('not a save!')).rejects.toThrow('notASave')
  await expect(unpack(btoa('{}'))).rejects.toThrow('notASave')
  await expect(unpack('')).rejects.toThrow('notASave')
  await expect(unpack(code.slice(0, -9))).rejects.toThrow('damaged')
})
