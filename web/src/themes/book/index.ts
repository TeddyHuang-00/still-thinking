import './fonts.css'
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

/** A printed puzzle book: newsprint, black ink and one spot colour per game. */
const book: Theme = {
  id: 'book',
  fonts: {
    // Don't use tabular digits with Besley: its tabular zero is always thin.
    display: "'Besley Variable', 'Still Thinking Song', 'Rockwell', 'Georgia', serif",
    body: "'Libre Franklin Variable', 'Franklin Gothic Book', 'Arial', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC', sans-serif",
  },
  shape: { radius: '3px', line: '1px', frame: '3px' },
  palettes: {
    light: {
      background: '#e9ece8',
      surface: '#f9faf7',
      text: '#1b222e',
      textSoft: '#525b68',
      line: '#aeb5b1',
      danger: '#b0261f',
      games: {
        mines: { accent: '#0a6b5a', onAccent: '#ffffff' },
        merge: { accent: '#8c4708', onAccent: '#ffffff' },
        tower: { accent: '#3f4aa3', onAccent: '#ffffff' },
        snake: { accent: '#8f2468', onAccent: '#ffffff' },
        sudoku: { accent: '#00607f', onAccent: '#ffffff' },
        pipes: { accent: '#56610d', onAccent: '#ffffff' },
        nonogram: { accent: '#6b3fa0', onAccent: '#ffffff' },
      },
    },
    dark: {
      background: '#141922',
      surface: '#1c232e',
      text: '#e8eae5',
      textSoft: '#a7afba',
      line: '#46505f',
      danger: '#ff8b7b',
      games: {
        mines: { accent: '#5cc7ae', onAccent: '#0d1714' },
        merge: { accent: '#e5a662', onAccent: '#1a1208' },
        tower: { accent: '#a3b0f5', onAccent: '#10132a' },
        snake: { accent: '#ee96c9', onAccent: '#2a0c1e' },
        sudoku: { accent: '#74c6e8', onAccent: '#07161d' },
        pipes: { accent: '#bfcb5c', onAccent: '#15170a' },
        nonogram: { accent: '#c9a4f2', onAccent: '#1c0f2c' },
      },
    },
  },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    award: Award,
    stamp: Stamp,
  },
  terms: {
    en: {
      light: 'Day edition',
      dark: 'Night edition',
      progress: 'Editions',
      edition: (number) => `Edition No. ${number}`,
      newEdition: 'Publish a new edition',
      volume: (number) => `Volume ${number}`,
      newVolume: (number) => `Start Volume ${number}`,
    },
    zh: {
      light: '日报',
      dark: '晚报',
      progress: '发行',
      edition: (number) => `第\u00a0${number}\u00a0版`,
      newEdition: '发行新版',
      volume: (number) => `第\u00a0${number}\u00a0辑`,
      newVolume: (number) => `开启第\u00a0${number}\u00a0辑`,
    },
  },
}

export default book
