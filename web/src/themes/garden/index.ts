import '../cosy/fonts.css'
import '../cosy/look.css'
import './look.css'
import { BODY, HAPPY, said, words } from '../cosy'
import Desk from '../cosy/Desk.svelte'
import fredoka from '../cosy/fonts/fredoka.woff2?url'
import nunito from '../cosy/fonts/nunito.woff2?url'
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

/** A garden in which everything is cut from paper, by day and by moonlight. */
const garden: Theme = {
  id: 'garden',
  fonts: { display: `'Still Thinking Fredoka', ${HAPPY}, ${BODY}`, body: BODY },
  shape: { radius: '12px', line: '2px', frame: '0px' },
  palettes: {
    light: {
      scheme: 'light',
      background: '#fffaf0',
      surface: '#fffdf6',
      text: '#2a4235',
      textSoft: '#586b5c',
      line: '#e2d8bf',
      outline: '#c9bd9d',
      danger: '#b3341f',
      games: {
        mines: { accent: '#2f7550', onAccent: '#ffffff' },
        merge: { accent: '#b04a24', onAccent: '#ffffff' },
        tower: { accent: '#86447a', onAccent: '#ffffff' },
        snake: { accent: '#8a6200', onAccent: '#ffffff' },
        sudoku: { accent: '#2b6a98', onAccent: '#ffffff' },
        pipes: { accent: '#127579', onAccent: '#ffffff' },
        nonogram: { accent: '#b8325a', onAccent: '#ffffff' },
        arrows: { accent: '#55701a', onAccent: '#ffffff' },
      },
    },
    dark: {
      scheme: 'dark',
      background: '#203444',
      surface: '#26404f',
      text: '#f3f1e2',
      textSoft: '#b9c8c2',
      line: '#3f5b69',
      outline: '#5d7a86',
      danger: '#ff9d86',
      games: {
        mines: { accent: '#8fd3a0', onAccent: '#0c2416' },
        merge: { accent: '#f7ae7c', onAccent: '#2b1204' },
        tower: { accent: '#dcaadb', onAccent: '#2a0f2a' },
        snake: { accent: '#f3cd5c', onAccent: '#2c2003' },
        sudoku: { accent: '#93cdf3', onAccent: '#07202f' },
        pipes: { accent: '#7ed6d2', onAccent: '#052524' },
        nonogram: { accent: '#ff9fb8', onAccent: '#360a18' },
        arrows: { accent: '#c0d97c', onAccent: '#1c2605' },
      },
    },
  },
  usual: (device) => device,
  options: {
    season: {
      is: 'choice',
      of: ['spring', 'summer', 'autumn', 'winter'],
      usual: () => 'summer',
    },
    breeze: { is: 'switch', usual: () => true },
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
      width: 0.42,
      corners: 'round',
      head: 'M-0.4 0.08Q-0.42 0 -0.36 -0.06L-0.07 -0.4Q0 -0.47 0.07 -0.4L0.36 -0.06Q0.42 0 0.4 0.08Q0.36 0.16 0.24 0.13Q0 0.06 -0.24 0.13Q-0.36 0.16 -0.4 0.08Z',
      inside: {
        width: 0.16,
        head: 'M-0.25 0.02L0 -0.29L0.25 0.02Q0 -0.06 -0.25 0.02Z',
        sign: '',
      },
    },
    award: Award,
    stamp: Stamp,
  },
  letters: { zh: () => import('../cosy/fonts/happy.css') },
  files: (language) => [fredoka, nunito, ...(language === 'zh' ? [happy] : [])],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: { light: 'Day', dark: 'Night' },
      options: {
        season: {
          name: 'Season',
          of: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
        },
        breeze: { name: 'A light breeze' },
        words: { name: 'Plain words' },
      },
      ...said.en,
    },
    zh: {
      palettes: { light: '白天', dark: '夜晚' },
      options: {
        season: {
          name: '季节',
          of: { spring: '春', summer: '夏', autumn: '秋', winter: '冬' },
        },
        breeze: { name: '微风' },
        words: { name: '说大白话' },
      },
      ...said.zh,
    },
  },
}

export default garden
