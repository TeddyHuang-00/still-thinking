import { expect, test } from 'vitest'
import { folderOf, HOME, resolve, short } from './folders'

test.each([
  ['.', '/home/you/mines'],
  ['..', HOME],
  ['../', HOME],
  ['../snake', '/home/you/snake'],
  ['../../guest//', '/home/guest'],
  ['~', HOME],
  ['~/snake/', '/home/you/snake'],
  ['~guest', '/home/guest'],
  ['~you/.', HOME],
  ['/', '/'],
  ['/home/./you/../guest', '/home/guest'],
  ['../../..', '/'],
])('%s leads to %s', (written, path) => {
  expect(resolve(written, folderOf('mines'))).toBe(path)
})

test('no path leads out of everything', () => {
  expect(resolve('/..', HOME)).toBeUndefined()
  expect(resolve('../../../..', folderOf('mines'))).toBeUndefined()
})

test('only what is at home is written with a wave', () => {
  expect(short(folderOf('merge'))).toBe('~/2048')
  expect(short(HOME)).toBe('~')
  expect(short('/home')).toBe('/home')
  expect(short('/home/younger')).toBe('/home/younger')
})
