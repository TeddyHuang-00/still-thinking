import { expect, test } from 'vitest'
import { plainly } from './plain'
import russian from './ru'
import album from './ru/album'
import plain from './ru/plain'
import { form } from './ru/forms'
import later from './ru/later'
import shell from './ru/shell'

test.each([
  [0, 'ходов'],
  [1, 'ход'],
  [2, 'хода'],
  [4, 'хода'],
  [5, 'ходов'],
  [11, 'ходов'],
  [12, 'ходов'],
  [14, 'ходов'],
  [21, 'ход'],
  [22, 'хода'],
  [111, 'ходов'],
  [114, 'ходов'],
  [121, 'ход'],
  [122, 'хода'],
  [1.5, 'хода'],
] as const)('Russian word forms after %s', (n, word) => {
  expect(form(n, 'ход', 'хода', 'ходов')).toBe(word)
})

test('the resource name matches the rounded price on the button', () => {
  const { stock, within } = russian
  expect(within(stock.hours)).toBe('чипы')
  expect(within(stock.hours, 1)).toBe('чип')
  expect(within(stock.hours, 1.25)).toBe('чипа')
  expect(within(stock.hours, 4.1)).toBe('чипов')
  expect(within(stock.plates, 21)).toBe('пиксель')
  expect(within(stock.signals, 12)).toBe('сигналов')
  expect(within(stock.insight, 1_000_001)).toBe('токенов')
  expect(shell.missing(4.01, stock.hours)).toBe('Нужно ещё 5 чипов.')
})

test('Russian board feedback agrees with counts after the first ten', () => {
  expect(later.snake.bites(11)).toBe('11 кусочков')
  expect(later.snake.bites(21)).toBe('21 кусочек')
  expect(later.sudoku.playing(21)).toBe('Осталась 21 клетка')
  expect(later.tower.disks(12)).toBe('12 дисков')
  expect(shell.agents(22)).toBe('22 агента')
  expect(album.share.solved(22)).toBe('победы')
  expect(album.share.solved(111)).toBe('побед')
  expect(album.share.solved(1_234_567_891)).toBe('побед')
  expect(album.share.message(1_234_567_892)).toContain(' побед,')
  expect(later.progress.price(100_021)).toMatch(/ параметров$/)
  expect(later.password.inside(100_021).label).toMatch(/ ходов$/)
})

test('plain words distinguish a new chapter from a software update and keep game names', () => {
  const text = plainly(russian, plain.words, plain.text)
  expect(text.steps.edition(2)).toBe('Глава 2')
  expect(text.update.body).toBe(russian.update.body)
  expect(text.games.reversi).toBe('Реверси')
  expect(text.within(text.stock.insight, 1)).toBe('идея')
  expect(text.within(text.stock.insight, 4)).toBe('идеи')
  expect(text.within(text.stock.insight, 11)).toBe('идей')
  expect(text.within(text.stock.flow, 7)).toBe('воды')
})
