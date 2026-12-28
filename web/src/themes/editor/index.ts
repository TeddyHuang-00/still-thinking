import './look.css'
import { cursor } from '../options'
import mono from '../terminal/fonts/mono.woff2?url'
import type { Theme } from '../types'
import Award from './Award.svelte'
import Desk from './Desk.svelte'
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

const CHINESE =
  "'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC'"
const SYSTEM = `system-ui, -apple-system, 'Segoe UI Variable', 'Segoe UI', ${CHINESE}, sans-serif`
const INTER = `'Still Thinking Inter', Inter, ${CHINESE}, system-ui, sans-serif`
const fonts = { display: INTER, body: INTER }

/** Where code is written, in the style of one editor or another. */
const editor: Theme = {
  id: 'editor',
  fonts: { display: SYSTEM, body: SYSTEM },
  shape: { radius: '4px', line: '1px', frame: '1px' },
  palettes: {
    dark: {
      scheme: 'dark',
      background: '#191a1b',
      surface: '#121314',
      text: '#d0d0d0',
      textSoft: '#959595',
      line: '#2a2b2c',
      outline: '#45474a',
      danger: '#ff7b72',
      games: {
        mines: { accent: '#7ee787', onAccent: '#0b1a0d' },
        merge: { accent: '#ffa657', onAccent: '#1f1002' },
        tower: { accent: '#79c0ff', onAccent: '#04121f' },
        snake: { accent: '#e3b341', onAccent: '#1a1302' },
        sudoku: { accent: '#d2a8ff', onAccent: '#180a28' },
        pipes: { accent: '#56d4dd', onAccent: '#031517' },
        nonogram: { accent: '#ff9bce', onAccent: '#220714' },
        arrows: { accent: '#b5d45c', onAccent: '#131a03' },
      },
    },
    light: {
      scheme: 'light',
      background: '#fafafd',
      surface: '#ffffff',
      text: '#202020',
      textSoft: '#606060',
      line: '#e6e7ea',
      outline: '#c4c7cc',
      danger: '#c4232b',
      games: {
        mines: { accent: '#116329', onAccent: '#ffffff' },
        merge: { accent: '#953800', onAccent: '#ffffff' },
        tower: { accent: '#0550ae', onAccent: '#ffffff' },
        snake: { accent: '#7d4e00', onAccent: '#ffffff' },
        sudoku: { accent: '#6639ba', onAccent: '#ffffff' },
        pipes: { accent: '#0f6e75', onAccent: '#ffffff' },
        nonogram: { accent: '#b0307c', onAccent: '#ffffff' },
        arrows: { accent: '#4d6b00', onAccent: '#ffffff' },
      },
    },
  },
  styles: {
    islands: {
      dark: {
        scheme: 'dark',
        fonts,
        background: '#26282c',
        surface: '#191a1c',
        text: '#d1d3d9',
        textSoft: '#9fa2a8',
        line: '#33353b',
        outline: '#4e5157',
        danger: '#f7787e',
        games: {
          mines: { accent: '#73bd79', onAccent: '#0c1a0e' },
          merge: { accent: '#e08855', onAccent: '#1e0f05' },
          tower: { accent: '#66b0f7', onAccent: '#061320' },
          snake: { accent: '#d5b778', onAccent: '#1a1406' },
          sudoku: { accent: '#b99bf8', onAccent: '#150c26' },
          pipes: { accent: '#2fbac6', onAccent: '#031618' },
          nonogram: { accent: '#e892be', onAccent: '#200b16' },
          arrows: { accent: '#b3ae60', onAccent: '#171605' },
        },
      },
      light: {
        scheme: 'light',
        fonts,
        background: '#e9eaee',
        surface: '#ffffff',
        text: '#1a1b1e',
        textSoft: '#5a5d63',
        line: '#e1e3e8',
        outline: '#c9ccd6',
        danger: '#bc2831',
        games: {
          mines: { accent: '#056b15', onAccent: '#ffffff' },
          merge: { accent: '#944a08', onAccent: '#ffffff' },
          tower: { accent: '#1750eb', onAccent: '#ffffff' },
          snake: { accent: '#755200', onAccent: '#ffffff' },
          sudoku: { accent: '#871094', onAccent: '#ffffff' },
          pipes: { accent: '#00627a', onAccent: '#ffffff' },
          nonogram: { accent: '#ab1f61', onAccent: '#ffffff' },
          arrows: { accent: '#53620a', onAccent: '#ffffff' },
        },
      },
    },
  },
  usual: (device) => device,
  options: {
    style: { is: 'choice', of: ['panels', 'islands'], usual: () => 'panels' },
    size: { is: 'choice', of: ['small', 'medium', 'large'], usual: () => 'small' },
    numbers: { is: 'switch', usual: () => true },
    cursor,
  },
  layout: { frame: Frame, desk: Desk, panes: true },
  skins: {
    minesCell: MinesCell,
    mergeTile: MergeTile,
    towerDisk: TowerDisk,
    snake: { body: SnakeBody, head: SnakeHead, food: SnakeFood },
    sudokuDigit: SudokuDigit,
    pipesTile: PipesTile,
    nonogramSquare: NonogramSquare,
    arrow: { width: 0.14, corners: 'round', head: 'M0 -0.34L0.26 0.14H-0.26z' },
    award: Award,
    stamp: Stamp,
  },
  files: () => [mono],
  miniatures: () => import('./miniatures'),
  terms: {
    en: {
      palettes: {
        light: 'Light',
        dark: 'Dark',
      },
      options: {
        style: { name: 'Style', of: { panels: 'Panels', islands: 'Islands' } },
        size: { name: 'Text size', of: { small: 'Small', medium: 'Medium', large: 'Large' } },
        numbers: { name: 'Line numbers' },
        cursor: { name: 'Cursor', of: { block: 'Block', bar: 'Bar', underscore: 'Underline' } },
      },
      progress: 'Training',
      edition: (number) => `Version ${number}`,
      newEdition: 'Train a new version',
      volume: (number) => `Generation ${number}`,
      newVolume: (number) => `Hand over to Generation ${number}`,
      panes: {
        explorer: 'Explorer',
        project: 'Project',
        shop: 'Extensions',
        plugins: 'Plugins',
        controls: 'Controls',
        agents: 'Agents',
        notes: 'Notes',
        terminal: 'Terminal',
        training: 'Training',
        skills: 'Skills',
        memory: 'Memory',
        handover: 'Handover',
      },
    },
    zh: {
      palettes: {
        light: '浅色',
        dark: '深色',
      },
      options: {
        style: { name: '风格', of: { panels: '面板', islands: '岛屿' } },
        size: { name: '文字大小', of: { small: '小', medium: '中', large: '大' } },
        numbers: { name: '行号' },
        cursor: { name: '光标', of: { block: '方块', bar: '竖线', underscore: '下划线' } },
      },
      progress: '训练',
      edition: (number) => `版本\u00a0${number}`,
      newEdition: '训练新版本',
      volume: (number) => `第\u00a0${number}\u00a0代`,
      newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
      panes: {
        explorer: '资源管理器',
        project: '项目',
        shop: '扩展',
        plugins: '插件',
        controls: '操作',
        agents: '智能体',
        notes: '备注',
        terminal: '终端',
        training: '训练',
        skills: '技能',
        memory: '记忆',
        handover: '交接',
      },
    },
  },
}

export default editor
