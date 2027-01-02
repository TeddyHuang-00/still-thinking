import type { News } from '../news'
import Letters from './Letters.svelte'

const news: News = {
  name: {
    en: 'Babel',
    ru: 'Вавилон',
    zh: '巴别塔',
    ja: 'バベル',
    ko: '바벨',
    es: 'Babel',
    de: 'Babel',
    fr: 'Babel',
  },
  date: '2026-12-28',
  items: [
    {
      Picture: Letters,
      words: {
        en: {
          heading: 'Five more languages',
          body: 'Japanese, Korean, Spanish, German and French. No native speaker has read them yet, so better words are welcome.',
        },
        ru: {
          heading: 'Ещё пять языков',
          body: 'Японский, корейский, испанский, немецкий и французский. Носители этих языков ещё не проверяли перевод. Будем рады твоим предложениям.',
        },
        zh: {
          heading: '多了五种语言',
          body: '日文、韩文、西班牙文、德文和法文。还没请母语者看过，欢迎告诉我们更好的说法。',
        },
        ja: {
          heading: '新しい言語が5つ',
          body: '日本語、韓国語、スペイン語、ドイツ語、フランス語。まだネイティブの確認を受けていないので、もっといい言葉があれば教えてください。',
        },
        ko: {
          heading: '새로운 언어 다섯 가지',
          body: '일본어, 한국어, 스페인어, 독일어, 프랑스어예요. 아직 원어민이 확인하지 않았으니, 더 나은 표현을 알려 주세요.',
        },
        es: {
          heading: 'Cinco idiomas más',
          body: 'Japonés, coreano, español, alemán y francés. Aún no los ha revisado ningún hablante nativo, así que toda mejora es bienvenida.',
        },
        de: {
          heading: 'Fünf neue Sprachen',
          body: 'Japanisch, Koreanisch, Spanisch, Deutsch und Französisch. Von Muttersprachlern geprüft sind sie noch nicht, bessere Worte sind also willkommen.',
        },
        fr: {
          heading: 'Cinq langues de plus',
          body: 'Japonais, coréen, espagnol, allemand et français. Aucun locuteur natif ne les a encore relus, alors toute meilleure idée est la bienvenue.',
        },
      },
    },
  ],
}

export default news
