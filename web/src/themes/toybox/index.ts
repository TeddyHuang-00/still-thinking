import '../cosy/fonts.css'
import '../cosy/look.css'
import './look.css'
import { BODY, HAPPY, said, words } from '../cosy'
import Desk from '../cosy/Desk.svelte'
import baloo from '../cosy/fonts/baloo.woff2?url'
import nunito from '../cosy/fonts/nunito.woff2?url'
import felt from './materials/felt.webp?url'
import grain from './materials/grain.webp?url'
import table from './materials/table.webp?url'
import happy from '../cosy/fonts/happy-1.woff2?url'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Frame from './Frame.svelte'
import MergeTile from './MergeTile.svelte'
import MinesCell from './MinesCell.svelte'
import NonogramSquare from './NonogramSquare.svelte'
import PipesTile from './PipesTile.svelte'
import SnakeBody from './SnakeBody.svelte'
import SnakeCourt from './SnakeCourt.svelte'
import SnakeFood from './SnakeFood.svelte'
import SnakeHead from './SnakeHead.svelte'
import Stamp from './Stamp.svelte'
import SudokuDigit from './SudokuDigit.svelte'
import TowerDisk from './TowerDisk.svelte'

/** Old toys of wood and felt on a table, by day and under a lamp. */
const toybox: Theme = {
  id: 'toybox',
  fonts: { display: `'Still Thinking Baloo', ${HAPPY}, ${BODY}`, body: BODY },
  shape: { radius: '10px', line: '2px', frame: '0px' },
  palettes: {
    light: {
      scheme: 'light',
      background: '#f8e3bb',
      surface: '#fbebc9',
      text: '#43230f',
      textSoft: '#66462d',
      line: '#d9b583',
      outline: '#b98a52',
      danger: '#a32a17',
      games: {
        mines: { accent: '#2b6845', onAccent: '#ffffff' },
        merge: { accent: '#a5421c', onAccent: '#ffffff' },
        tower: { accent: '#713f8b', onAccent: '#ffffff' },
        snake: { accent: '#7c5100', onAccent: '#ffffff' },
        sudoku: { accent: '#235f8a', onAccent: '#ffffff' },
        pipes: { accent: '#116669', onAccent: '#ffffff' },
        nonogram: { accent: '#a32b52', onAccent: '#ffffff' },
        arrows: { accent: '#525f10', onAccent: '#ffffff' },
      },
    },
    dark: {
      scheme: 'dark',
      background: '#482f1e',
      surface: '#553824',
      text: '#fcecd0',
      textSoft: '#dcc09a',
      line: '#775338',
      outline: '#997048',
      danger: '#ffa48c',
      games: {
        mines: { accent: '#9bd6a6', onAccent: '#0d2415' },
        merge: { accent: '#ffb787', onAccent: '#331504' },
        tower: { accent: '#e2bbea', onAccent: '#2b1033' },
        snake: { accent: '#f5cf6a', onAccent: '#2f2102' },
        sudoku: { accent: '#a6d5f4', onAccent: '#082233' },
        pipes: { accent: '#8edcd6', onAccent: '#062826' },
        nonogram: { accent: '#ffb0c3', onAccent: '#3a0c1b' },
        arrows: { accent: '#cfdc86', onAccent: '#1f2806' },
      },
    },
  },
  usual: (device) => device,
  options: {
    felt: { is: 'choice', of: ['green', 'blue', 'red', 'grey'], usual: () => 'green' },
    wood: { is: 'choice', of: ['oak', 'walnut', 'white'], usual: () => 'oak' },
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
    arrow: {
      width: 0.46,
      corners: 'round',
      head: 'M-0.44 0.12L-0.42 0.02L-0.07 -0.41Q0 -0.47 0.07 -0.41L0.42 0.02L0.44 0.12Q0.42 0.18 0.34 0.18H-0.34Q-0.42 0.18 -0.44 0.12Z',
      inside: {
        width: 0.27,
        head: 'M-0.31 0.06L0 -0.33L0.31 0.06Z',
        sign: '',
      },
    },
    award: Award,
    stamp: Stamp,
  },
  letters: { zh: () => import('../cosy/fonts/happy.css') },
  files: (language) => [baloo, nunito, felt, grain, table, ...(language === 'zh' ? [happy] : [])],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: { light: 'Daylight', dark: 'Lamplight' },
      options: {
        felt: {
          name: 'Felt',
          of: { green: 'Green', blue: 'Blue', red: 'Red', grey: 'Grey' },
        },
        wood: { name: 'Table', of: { oak: 'Oak', walnut: 'Walnut', white: 'White' } },
        words: { name: 'Plain words' },
      },
      ...said.en,
    },
    zh: {
      palettes: { light: '日光', dark: '灯光' },
      options: {
        felt: { name: '绒布', of: { green: '绿', blue: '蓝', red: '红', grey: '灰' } },
        wood: { name: '桌面', of: { oak: '橡木', walnut: '胡桃木', white: '白漆' } },
        words: { name: '说大白话' },
      },
      ...said.zh,
    },
  },
}

export default toybox
