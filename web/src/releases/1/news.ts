import type { News } from '../news'
import Start from '../../themes/previews/Book.svelte'

const news: News = {
  name: {
    en: 'Hello, world',
    ru: 'Привет, мир',
    zh: '你好，世界',
    ja: 'こんにちは、世界',
    ko: '안녕, 세상',
    es: 'Hola, mundo',
    de: 'Hallo, Welt',
    fr: 'Bonjour, le monde',
  },
  date: '2026-12-27',
  items: [
    {
      Picture: Start,
      words: {
        en: { heading: 'Hello, world!', body: 'The game went online.' },
        ru: { heading: 'Привет, мир!', body: 'Игра вышла в свет.' },
        zh: { heading: '你好，世界！', body: '游戏上线了。' },
        ja: { heading: 'Hello, world!', body: 'ゲームを公開しました。' },
        ko: { heading: 'Hello, world!', body: '게임이 온라인에 올라왔어요.' },
        es: { heading: 'Hello, world!', body: 'El juego está en línea.' },
        de: { heading: 'Hello, world!', body: 'Das Spiel ging online.' },
        fr: { heading: 'Hello, world!', body: 'Le jeu est en ligne.' },
      },
    },
  ],
}

export default news
