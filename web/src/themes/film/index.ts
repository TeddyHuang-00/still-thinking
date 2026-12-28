import './fonts.css'
import './look.css'
import './boards.css'
import { said, words } from '../cosy'
import type { Palette, Theme } from '../types'
import Award from './Award.svelte'
import Desk from './Desk.svelte'
import edge from './fonts/edge.woff2?url'
import bold from './fonts/edge-bold.woff2?url'
import date from './fonts/date.woff2?url'
import pen from './fonts/pen.woff2?url'
import chinese from './fonts/brush.woff2?url'
import Frame from './Frame.svelte'
import grain from './materials/grain.webp?url'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import NonogramSquare from './NonogramSquare.svelte'
import { roll } from './photos'
import PipesTile from './PipesTile.svelte'
import SnakeBody from './SnakeBody.svelte'
import SnakeCourt from './SnakeCourt.svelte'
import SnakeFood from './SnakeFood.svelte'
import SnakeHead from './SnakeHead.svelte'
import Stamp from './Stamp.svelte'
import SudokuDigit from './SudokuDigit.svelte'
import TowerDisk from './TowerDisk.svelte'

const EDGE =
  "'Still Thinking Edge', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC', sans-serif"

const table: Omit<Palette, 'games'> = {
  scheme: 'light',
  background: '#e9ecea',
  surface: '#fbfaf5',
  text: '#22211f',
  textSoft: '#5a5752',
  line: '#cbccc7',
  outline: '#94958f',
  danger: '#b3200f',
}

/** Under a safelight, nearly everything is a shade of red. */
const darkroom: Omit<Palette, 'games'> = {
  scheme: 'dark',
  background: '#1c0605',
  surface: '#2b0f0c',
  text: '#ffd3c8',
  textSoft: '#d6978d',
  line: '#57231d',
  outline: '#8a3d33',
  danger: '#ff8168',
}

const light = { onAccent: '#ffffff' }
const red = { onAccent: '#2a0503' }

/** A light table by day and a darkroom at night, with everything on film. */
const film: Theme = {
  id: 'film',
  fonts: { display: EDGE, body: EDGE },
  shape: { radius: '2px', line: '1px', frame: '0px' },
  palettes: {
    light: {
      ...table,
      games: {
        mines: { accent: '#8c5200', ...light },
        merge: { accent: '#ac3a12', ...light },
        tower: { accent: '#7b3f8f', ...light },
        snake: { accent: '#6b5f00', ...light },
        sudoku: { accent: '#1f5a9c', ...light },
        pipes: { accent: '#0c666c', ...light },
        nonogram: { accent: '#ab2260', ...light },
        arrows: { accent: '#2b693b', ...light },
      },
    },
    dark: {
      ...darkroom,
      games: {
        mines: { accent: '#ffb15c', ...red },
        merge: { accent: '#ff8f66', ...red },
        tower: { accent: '#f59ac0', ...red },
        snake: { accent: '#ffd166', ...red },
        sudoku: { accent: '#ffab9b', ...red },
        pipes: { accent: '#f7c39a', ...red },
        nonogram: { accent: '#ff8f93', ...red },
        arrows: { accent: '#e8c27a', ...red },
      },
    },
  },
  styles: {
    mono: {
      light: {
        ...table,
        games: {
          mines: { accent: '#2f2f2d', ...light },
          merge: { accent: '#4b4b48', ...light },
          tower: { accent: '#5a5a57', ...light },
          snake: { accent: '#3d3d3b', ...light },
          sudoku: { accent: '#525250', ...light },
          pipes: { accent: '#363634', ...light },
          nonogram: { accent: '#444442', ...light },
          arrows: { accent: '#5a5a57', ...light },
        },
      },
      dark: {
        ...darkroom,
        games: {
          mines: { accent: '#ffc4b6', ...red },
          merge: { accent: '#ff9d87', ...red },
          tower: { accent: '#f2a899', ...red },
          snake: { accent: '#ffb09c', ...red },
          sudoku: { accent: '#ffbdae', ...red },
          pipes: { accent: '#f59b87', ...red },
          nonogram: { accent: '#ffa793', ...red },
          arrows: { accent: '#ffc9bc', ...red },
        },
      },
    },
  },
  usual: (device) => device,
  options: {
    style: { is: 'choice', of: ['vivid', 'mono'], usual: () => 'vivid' },
    leaks: { is: 'switch', usual: () => true },
    words,
  },
  layout: { frame: Frame, desk: Desk },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { court: SnakeCourt, body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    // Two strokes with a wax pencil
    arrow: {
      width: 0.24,
      corners: 'round',
      head: 'M-0.35 0.17Q-0.13 -0.05 0.01 -0.36Q0.14 -0.06 0.36 0.14L0.24 0.25Q0.1 0.11 0.11 0.02L-0.11 0.02Q-0.1 0.12 -0.24 0.28Z',
    },
    award: Award,
    stamp: Stamp,
  },
  files: (language, option) => [
    edge,
    bold,
    date,
    pen,
    grain,
    ...roll(String(option('style'))),
    ...(language === 'zh' ? [chinese] : []),
  ],
  miniatures: () => import('./miniatures').then(({ develop }) => develop()),
  terms: {
    en: {
      palettes: { light: 'Light table', dark: 'Darkroom' },
      options: {
        style: { name: 'Film', of: { vivid: 'Vivid colour', mono: 'Black and white' } },
        leaks: { name: 'Light leaks' },
        words: { name: 'Plain words' },
      },
      ...said.en,
    },
    zh: {
      palettes: { light: '灯箱', dark: '暗房' },
      options: {
        style: { name: '胶卷', of: { vivid: '浓郁彩色', mono: '黑白' } },
        leaks: { name: '漏光' },
        words: { name: '说大白话' },
      },
      ...said.zh,
    },
  },
}

export default film
