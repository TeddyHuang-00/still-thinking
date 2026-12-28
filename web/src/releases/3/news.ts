import type { News } from '../news'
import Leaving from './Leaving.svelte'
import Wires from './Wires.svelte'

const news: News = {
  name: { en: 'Chain reaction', zh: '连锁反应' },
  date: '2026-12-27',
  items: [
    {
      about: 'arrows',
      Picture: Leaving,
      words: {
        en: {
          heading: 'A new game: Arrows',
          body: 'Send every arrow off the board. It pays most when each one frees the next.',
        },
        zh: {
          heading: '新游戏：箭头',
          body: '把箭头一支支送出盘面。如果每一支都给下一支让出路来，赚得最多。',
        },
      },
    },
    {
      about: 'arrows',
      Picture: Wires,
      words: {
        en: {
          heading: 'Hooks',
          body: 'Arrows pays for rules of your own. Win in one game, and something happens in another.',
        },
        zh: {
          heading: '钩子',
          body: '玩箭头，就能给自己定规则：这边赢一盘，那边就有动静。',
        },
      },
    },
  ],
}

export default news
