import Crt from '../../themes/previews/Crt.svelte'
import Terminal from '../../themes/previews/Terminal.svelte'
import type { News } from '../news'
import Typing from './Typing.svelte'

const news: News = {
  date: '2026-12-28',
  items: [
    {
      Picture: Terminal,
      theme: 'terminal',
      words: {
        en: {
          heading: 'A terminal',
          body: 'Tabs, panes and a command line, for those who live in one anyway.',
        },
        zh: { heading: '终端主题', body: '标签、分屏，还有命令行。反正你也天天泡在里面。' },
      },
    },
    {
      Picture: Crt,
      theme: 'crt',
      words: {
        en: {
          heading: 'A much older terminal',
          body: 'One colour, and everything is made of characters.',
        },
        zh: { heading: '老得多的终端', body: '只有一种颜色，一切都由字符拼成。' },
      },
    },
    {
      Picture: Typing,
      words: {
        en: {
          heading: 'Type to play',
          body: 'In both, commands can do everything. Start with help. Not all of them are in there.',
        },
        zh: {
          heading: '打字也能玩',
          body: '在这两个主题里，什么都能用命令完成。先输入 help 看看。有些命令，它可不会告诉你。',
        },
      },
    },
  ],
}

export default news
