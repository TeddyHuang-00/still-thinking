import './fonts.css'
import Desk from '../../shell/Desk.svelte'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Frame from './Frame.svelte'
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

const FONT =
  "'Still Thinking Mono', 'SF Mono', 'Cascadia Mono', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC', monospace"

/** A terminal of today: one window with tabs, panes and a command line. */
const terminal: Theme = {
  id: 'terminal',
  fonts: { display: FONT, body: FONT },
  shape: { radius: '6px', line: '1px', frame: '1px' },
  palettes: {
    dark: {
      scheme: 'dark',
      background: '#0a0c11',
      surface: '#12151c',
      text: '#e6e9ef',
      textSoft: '#98a1b2',
      line: '#262b37',
      outline: '#3a4152',
      danger: '#ff8379',
      games: {
        mines: { accent: '#7ee2a8', onAccent: '#08130d' },
        merge: { accent: '#ffb870', onAccent: '#170e04' },
        tower: { accent: '#7fc4ff', onAccent: '#061019' },
        snake: { accent: '#f2d675', onAccent: '#151004' },
        sudoku: { accent: '#c3a6ff', onAccent: '#110a1f' },
        pipes: { accent: '#6ad8d3', onAccent: '#041312' },
        nonogram: { accent: '#ff9fc8', onAccent: '#1b0811' },
        arrows: { accent: '#b8e06a', onAccent: '#101504' },
      },
    },
    light: {
      scheme: 'light',
      background: '#e9ecf1',
      surface: '#fbfcfe',
      text: '#1b2130',
      textSoft: '#566074',
      line: '#d6dbe5',
      outline: '#b3bbca',
      danger: '#b3261e',
      games: {
        mines: { accent: '#0f6b3c', onAccent: '#ffffff' },
        merge: { accent: '#944600', onAccent: '#ffffff' },
        tower: { accent: '#0a5c9c', onAccent: '#ffffff' },
        snake: { accent: '#735600', onAccent: '#ffffff' },
        sudoku: { accent: '#6538bd', onAccent: '#ffffff' },
        pipes: { accent: '#07646a', onAccent: '#ffffff' },
        nonogram: { accent: '#a81f61', onAccent: '#ffffff' },
        arrows: { accent: '#456b00', onAccent: '#ffffff' },
      },
    },
  },
  usual: (device) => device,
  layout: { frame: Frame, desk: Desk },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    arrow: { width: 0.18, corners: 'round', head: 'M0 -0.34L0.28 0.18H-0.28z' },
    award: Award,
    stamp: Stamp,
  },
  terms: {
    en: {
      palettes: { light: 'Light', dark: 'Dark' },
      progress: 'Training',
      edition: (number) => `Version ${number}`,
      newEdition: 'Train a new version',
      volume: (number) => `Generation ${number}`,
      newVolume: (number) => `Hand over to Generation ${number}`,
    },
    zh: {
      palettes: { light: '浅色', dark: '深色' },
      progress: '训练',
      edition: (number) => `版本\u00a0${number}`,
      newEdition: '训练新版本',
      volume: (number) => `第\u00a0${number}\u00a0代`,
      newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
    },
  },
}

export default terminal
