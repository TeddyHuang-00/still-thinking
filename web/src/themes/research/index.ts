import './fonts.css'
import './look.css'
import './controls.css'
import { MediaQuery } from 'svelte/reactivity'
import stix from './fonts/stix.woff2?url'
import italic from './fonts/stix-italic.woff2?url'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Desk from './Desk.svelte'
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

/** Where the page has a margin. */
const wide = new MediaQuery('(min-width: 72rem)')

const STIX =
  "'Still Thinking Stix', 'STIX Two Text', 'Songti SC', 'STSong', 'Noto Serif SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'SimSun', 'Times New Roman', serif"

/** A paper that is still under review, in which every board is a figure. */
const research: Theme = {
  id: 'research',
  fonts: { display: STIX, body: STIX },
  shape: { radius: '3px', line: '1px', frame: '1px' },
  palettes: {
    light: {
      scheme: 'light',
      background: '#ffffff',
      surface: '#ffffff',
      text: '#1c1d22',
      textSoft: '#5a5d66',
      line: '#dcdee3',
      danger: '#c4232b',
      games: {
        mines: { accent: '#1f6fb0', onAccent: '#ffffff' },
        merge: { accent: '#b0560a', onAccent: '#ffffff' },
        tower: { accent: '#247a24', onAccent: '#ffffff' },
        snake: { accent: '#c62828', onAccent: '#ffffff' },
        sudoku: { accent: '#7a52ad', onAccent: '#ffffff' },
        pipes: { accent: '#84513f', onAccent: '#ffffff' },
        nonogram: { accent: '#ad3d88', onAccent: '#ffffff' },
        arrows: { accent: '#127684', onAccent: '#ffffff' },
      },
    },
    dark: {
      scheme: 'dark',
      background: '#16171b',
      surface: '#16171b',
      text: '#e6e7ea',
      textSoft: '#a4a8b2',
      line: '#353841',
      outline: '#b9bcc5',
      danger: '#ff8a80',
      games: {
        mines: { accent: '#7db4ec', onAccent: '#08131f' },
        merge: { accent: '#f2a65a', onAccent: '#1f1002' },
        tower: { accent: '#7cc77c', onAccent: '#081a08' },
        snake: { accent: '#f28b82', onAccent: '#260806' },
        sudoku: { accent: '#bda2e8', onAccent: '#150a26' },
        pipes: { accent: '#d3a593', onAccent: '#1f110b' },
        nonogram: { accent: '#e79bc9', onAccent: '#240a1a' },
        arrows: { accent: '#6cc5cf', onAccent: '#04181b' },
      },
    },
  },
  usual: (device) => device,
  options: {
    map: { is: 'choice', of: ['viridis', 'magma', 'cividis', 'blues'], usual: () => 'viridis' },
    curve: { is: 'switch', usual: () => true },
    lines: { is: 'switch', usual: () => true, offered: () => wide.current },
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
      width: 0.72,
      corners: 'round',
      head: 'M-0.33 0.2V-0.1Q-0.33 -0.16 -0.28 -0.2L-0.05 -0.4Q0 -0.44 0.05 -0.4L0.28 -0.2Q0.33 -0.16 0.33 -0.1V0.2Z',
      inside: {
        width: 0.64,
        head: 'M-0.32 0.25V-0.1Q-0.32 -0.14 -0.285 -0.17L-0.035 -0.385Q0 -0.415 0.035 -0.385L0.285 -0.17Q0.32 -0.14 0.32 -0.1V0.25Z',
        sign: 'M-0.15 0.06L0 -0.1L0.15 0.06',
      },
    },
    award: Award,
    stamp: Stamp,
  },
  files: () => [stix, italic],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: { light: 'Light', dark: 'Dark' },
      options: {
        map: {
          name: 'Colour map',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Blues' },
        },
        curve: { name: 'Income curve' },
        lines: { name: 'Line numbers' },
      },
      progress: 'Training',
      edition: (number) => `Version ${number}`,
      newEdition: 'Train a new version',
      volume: (number) => `Generation ${number}`,
      newVolume: (number) => `Hand over to Generation ${number}`,
      panes: {
        figure: 'Figure',
        table: 'Table',
        lead: ': ',
        controls: 'Controls',
        shop: 'Tools and upgrades.',
        income: 'Income over the last minute.',
        time: 'Time (s)',
        verdicts:
          'Under review.|Reviewer 1: accept.|Reviewer 2: strong reject.|Rebuttal sent.|Reviewer 2: weak reject.|Reviewer 2: I still disagree, but fine.|Accepted as a poster.',
        equal: '* You and your agents contributed equally.',
      },
    },
    zh: {
      palettes: { light: '浅色', dark: '深色' },
      options: {
        map: {
          name: '色阶',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: '蓝' },
        },
        curve: { name: '收入曲线' },
        lines: { name: '行号' },
      },
      progress: '训练',
      edition: (number) => `版本\u00a0${number}`,
      newEdition: '训练新版本',
      volume: (number) => `第\u00a0${number}\u00a0代`,
      newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
      panes: {
        figure: '图',
        table: '表',
        lead: '\u3000',
        controls: '操作',
        shop: '工具与升级',
        income: '最近一分钟的收入',
        time: '时间（秒）',
        verdicts:
          '审稿中|审稿人一：接收|审稿人二：坚决拒稿|已提交答复|审稿人二：倾向拒稿|审稿人二：仍不同意，但算了|已接收（海报）',
        equal: '* 你与智能体对本文贡献相同',
      },
    },
  },
}

export default research
