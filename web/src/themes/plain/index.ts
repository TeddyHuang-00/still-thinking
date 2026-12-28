import type { Theme } from '../types'
import Award from './Award.svelte'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import NonogramSquare from './NonogramSquare.svelte'
import PipesTile from './PipesTile.svelte'
import SnakeBody from './SnakeBody.svelte'
import SnakeFood from './SnakeFood.svelte'
import SnakeHead from './SnakeHead.svelte'
import Stamp from './Stamp.svelte'
import SudokuDigit from './SudokuDigit.svelte'
import TowerDisk from './TowerDisk.svelte'

/**
 * Deliberately unlike the book theme. The tests run the game in it to catch
 * anything that depends on paper, so it isn't offered to players.
 */
const plain: Theme = {
  id: 'plain',
  fonts: { display: 'monospace', body: 'monospace' },
  shape: { radius: '0px', line: '2px', frame: '6px' },
  palettes: {
    light: {
      scheme: 'light',
      background: '#ffffff',
      surface: '#ffffff',
      text: '#000000',
      textSoft: '#333333',
      line: '#cccccc',
      danger: '#aa0000',
      games: {
        mines: { accent: '#0000cc', onAccent: '#ffffff' },
        merge: { accent: '#880088', onAccent: '#ffffff' },
        tower: { accent: '#006600', onAccent: '#ffffff' },
        snake: { accent: '#775500', onAccent: '#ffffff' },
        sudoku: { accent: '#005577', onAccent: '#ffffff' },
        pipes: { accent: '#4a5400', onAccent: '#ffffff' },
        nonogram: { accent: '#6a1b9a', onAccent: '#ffffff' },
        arrows: { accent: '#8a3300', onAccent: '#ffffff' },
      },
    },
    dark: {
      scheme: 'dark',
      background: '#000000',
      surface: '#000000',
      text: '#ffffff',
      textSoft: '#cccccc',
      line: '#444444',
      danger: '#ff9999',
      games: {
        mines: { accent: '#99bbff', onAccent: '#000000' },
        merge: { accent: '#ff99ff', onAccent: '#000000' },
        tower: { accent: '#99ff99', onAccent: '#000000' },
        snake: { accent: '#ffdd66', onAccent: '#000000' },
        sudoku: { accent: '#66ddff', onAccent: '#000000' },
        pipes: { accent: '#d9e84a', onAccent: '#000000' },
        nonogram: { accent: '#d6a8ff', onAccent: '#000000' },
        arrows: { accent: '#ffb08a', onAccent: '#000000' },
      },
    },
  },
  usual: (device) => device,
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    arrow: { width: 0.2, corners: 'round', head: 'M0 -0.4L0.3 0.2H-0.3z' },
    award: Award,
    stamp: Stamp,
  },
  files: () => [],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: { light: 'Light', dark: 'Dark' },
      progress: 'Progress',
      edition: (number) => `Run ${number}`,
      newEdition: 'Start a new run',
      volume: (number) => `Round ${number}`,
      newVolume: (number) => `Start round ${number}`,
    },
    zh: {
      palettes: { light: '浅色', dark: '深色' },
      progress: '进度',
      edition: (number) => `第\u00a0${number}\u00a0局`,
      newEdition: '开始新的一局',
      volume: (number) => `第 ${number} 轮`,
      newVolume: (number) => `开始第 ${number} 轮`,
    },
  },
}

export default plain
