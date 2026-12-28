import './fonts.css'
import './look.css'
import { MediaQuery } from 'svelte/reactivity'
import besley from './fonts/besley.woff2?url'
import franklin from './fonts/libre-franklin.woff2?url'
import song from './fonts/song-1.woff2?url'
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

/** Where there is something beside the page. */
const wide = new MediaQuery('(min-width: 72rem)')

/**
 * Puzzles from a printer that fills endless paper: black ink and one spot colour per
 * game. At night, the same on a screen.
 */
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
      scheme: 'light',
      // Holes for the wheels that pull the paper along.
      edge: 'radial-gradient(circle, #c9cfcb 0.24rem, #b9c0bb 0.27rem, transparent 0.3rem)',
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
        arrows: { accent: '#2e6d16', onAccent: '#ffffff' },
      },
    },
    dark: {
      scheme: 'dark',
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
        arrows: { accent: '#8fd36b', onAccent: '#0f1a09' },
      },
    },
  },
  usual: (device) => device,
  options: {
    paper: { is: 'choice', of: ['blank', 'dotted', 'squared'], usual: () => 'blank' },
    holes: {
      is: 'switch',
      usual: () => true,
      offered: ({ edge }) => edge !== undefined && wide.current,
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
    arrow: { width: 0.3, corners: 'round', head: 'M0 -0.42L0.33 0.14H-0.33z' },
    award: Award,
    stamp: Stamp,
  },
  letters: { zh: () => import('./fonts/song.css') },
  files: (language) => [besley, franklin, ...(language === 'zh' ? [song] : [])],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: { light: 'Paper', dark: 'Screen' },
      options: {
        paper: { name: 'Pattern', of: { blank: 'Blank', dotted: 'Dotted', squared: 'Squared' } },
        holes: { name: 'Holes along the edges' },
      },
      progress: 'Training',
      edition: (number) => `Version ${number}`,
      newEdition: 'Train a new version',
      volume: (number) => `Generation ${number}`,
      newVolume: (number) => `Hand over to Generation ${number}`,
    },
    zh: {
      palettes: { light: '打印纸', dark: '屏幕' },
      options: {
        paper: { name: '底纹', of: { blank: '空白', dotted: '点阵', squared: '方格' } },
        holes: { name: '两侧的孔' },
      },
      progress: '训练',
      edition: (number) => `版本\u00a0${number}`,
      newEdition: '训练新版本',
      volume: (number) => `第\u00a0${number}\u00a0代`,
      newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
    },
  },
}

export default book
