import type { News } from '../news'
import Start from '../../themes/previews/Book.svelte'

const news: News = {
  name: { en: 'Hello, world', zh: '你好，世界' },
  date: '2026-12-27',
  items: [
    {
      Picture: Start,
      words: {
        en: { heading: 'Hello, world!', body: 'The game went online.' },
        zh: { heading: '你好，世界！', body: '游戏上线了。' },
      },
    },
  ],
}

export default news
