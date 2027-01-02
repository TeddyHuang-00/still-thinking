import type { News } from '../news'
import Leaving from './Leaving.svelte'
import Wires from './Wires.svelte'

const news: News = {
  name: {
    en: 'Chain reaction',
    ru: 'Цепная реакция',
    zh: '连锁反应',
    ja: '連鎖反応',
    ko: '연쇄 반응',
    es: 'Reacción en cadena',
    de: 'Kettenreaktion',
    fr: 'Réaction en chaîne',
  },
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
        ru: {
          heading: 'Новая игра «Стрелки»',
          body: 'Выпусти все стрелки с поля. Больше всего платят, если каждая освобождает путь следующей.',
        },
        zh: {
          heading: '新游戏：箭头',
          body: '把箭头一支支送出盘面。如果每一支都给下一支让出路来，赚得最多。',
        },
        ja: {
          heading: '新しいゲーム: 矢印',
          body: 'すべての矢印を盤面の外へ飛ばそう。1本が次の1本を自由にすると、いちばんもうかります。',
        },
        ko: {
          heading: '새 게임: 화살표',
          body: '모든 화살표를 판 밖으로 날려 보내세요. 하나가 다음 하나를 풀어 줄 때 가장 많이 벌어요.',
        },
        es: {
          heading: 'Un juego nuevo: Flechas',
          body: 'Saca todas las flechas del tablero. Paga más cuando cada una libera a la siguiente.',
        },
        de: {
          heading: 'Ein neues Spiel: Pfeile',
          body: 'Schick jeden Pfeil vom Feld. Am meisten bringt es, wenn jeder den nächsten befreit.',
        },
        fr: {
          heading: 'Un nouveau jeu, Flèches',
          body: 'Fais partir toutes les flèches de la grille. Ça rapporte le plus quand chacune libère la suivante.',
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
        ru: {
          heading: 'Хуки',
          body: 'За сигналы из «Стрелок» можно задавать свои правила. Победа в одной игре запускает событие в другой.',
        },
        zh: {
          heading: '钩子',
          body: '玩箭头，就能给自己定规则：这边赢一盘，那边就有动静。',
        },
        ja: {
          heading: 'フック',
          body: '矢印でかせぐと、自分だけのルールが作れます。こちらで勝つと、あちらで何かが起こります。',
        },
        ko: {
          heading: '훅',
          body: '화살표로 벌면 나만의 규칙을 만들 수 있어요. 이 게임에서 이기면 저 게임에서 무슨 일이 일어나요.',
        },
        es: {
          heading: 'Ganchos',
          body: 'Flechas paga tus propias reglas. Gana en un juego, y algo ocurre en otro.',
        },
        de: {
          heading: 'Hooks',
          body: 'Pfeile bezahlt eigene Regeln. Gewinn in einem Spiel, und in einem anderen passiert etwas.',
        },
        fr: {
          heading: 'Des hooks',
          body: 'Flèches finance tes propres règles. Gagne dans un jeu, et il se passe quelque chose dans un autre.',
        },
      },
    },
  ],
}

export default news
