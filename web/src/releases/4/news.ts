import Editor from '../../themes/previews/Editor.svelte'
import Film from '../../themes/previews/Film.svelte'
import Garden from '../../themes/previews/Garden.svelte'
import Random from '../../themes/previews/Random.svelte'
import Research from '../../themes/previews/Research.svelte'
import Toybox from '../../themes/previews/Toybox.svelte'
import type { News } from '../news'

const news: News = {
  name: { en: 'Dress code', zh: '代码的新衣' },
  date: '2026-12-28',
  items: [
    {
      Picture: Garden,
      theme: 'garden',
      words: {
        en: {
          heading: 'A garden',
          body: 'Cut out of paper, in four seasons. It says everything in plain words, for those who don’t write code.',
        },
        zh: {
          heading: '花园主题',
          body: '纸剪出来的四季。这里说的都是大白话，不会写代码也看得懂。',
        },
      },
    },
    {
      Picture: Toybox,
      theme: 'toybox',
      words: {
        en: {
          heading: 'A toy box',
          body: 'Wood, felt and marbles on an old table. The words are plain here, too.',
        },
        zh: { heading: '玩具箱主题', body: '旧桌子上的木块、绒布和弹珠。说的也是大白话。' },
      },
    },
    {
      Picture: Film,
      theme: 'film',
      words: {
        en: {
          heading: 'A roll of film',
          body: 'Boards that develop on a light table, or in the darkroom. In colour, or in black and white.',
        },
        zh: { heading: '胶片主题', body: '每一盘都在灯箱上或暗房里慢慢显影，彩色和黑白任选。' },
      },
    },
    {
      Picture: Editor,
      theme: 'editor',
      words: {
        en: {
          heading: 'A code editor',
          body: 'Every game is a file, and from afar it looks like work.',
        },
        zh: { heading: '编辑器主题', body: '每个游戏都是一个文件，远远看去就像在干活。' },
      },
    },
    {
      Picture: Research,
      theme: 'research',
      words: {
        en: { heading: 'A paper', body: 'Every board is a figure, and every win is significant.' },
        zh: { heading: '论文主题', body: '每一盘都是一张插图，每一胜都有显著性。' },
      },
    },
    {
      Picture: Random,
      words: {
        en: {
          heading: 'Or leave it to chance',
          body: 'Random, in the menu under Look, picks another theme on every visit.',
        },
        zh: { heading: '也可以听天由命', body: '在菜单的外观里选随机，每次打开都换一个主题。' },
      },
    },
  ],
}

export default news
