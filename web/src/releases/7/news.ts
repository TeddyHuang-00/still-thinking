import type { News } from '../news'
import Cells from './Cells.svelte'
import Discs from './Discs.svelte'
import Doors from './Doors.svelte'
import Slots from './Slots.svelte'

const news: News = {
  name: {
    en: 'Second thoughts',
    ru: 'Если подумать ещё',
    zh: '三思',
    ja: '再考',
    ko: '다시 생각해 보니',
    es: 'Pensándolo bien',
    de: 'Hintergedanken',
    fr: 'Réflexion faite',
  },
  date: '2027-01-01',
  items: [
    {
      until: 'password',
      Picture: Doors,
      words: {
        en: {
          heading: 'Something for later',
          body: 'The new parts are further along than you are. Please look surprised when you get there.',
        },
        ru: {
          heading: 'Кое-что на потом',
          body: 'Новинки ждут тебя чуть дальше. Когда доберёшься до них, сделай удивлённый вид.',
        },
        zh: {
          heading: '留到以后',
          body: '新东西都在更远的地方，你还没走到。到时候，记得装出吃惊的样子。',
        },
        ja: {
          heading: 'お楽しみはこの先',
          body: '新しいものは、今いる場所よりずっと先にあります。着いたら、ちゃんと驚いてください。',
        },
        ko: {
          heading: '나중을 위한 것',
          body: '새로운 것들은 지금보다 한참 뒤에 나와요. 도착하면 꼭 놀란 척해 주세요.',
        },
        es: {
          heading: 'Para más adelante',
          body: 'Lo nuevo está más lejos de donde vas ahora. Cuando llegues, pon cara de sorpresa.',
        },
        de: {
          heading: 'Etwas für später',
          body: 'Das Neue liegt weiter vorn, als du gerade bist. Sei bitte überrascht, wenn du dort ankommst.',
        },
        fr: {
          heading: 'Pour plus tard',
          body: 'Les nouveautés sont plus loin que là où tu en es. Une fois là-bas, prends un air surpris.',
        },
      },
    },
    {
      about: 'password',
      Picture: Slots,
      words: {
        en: {
          heading: 'A new game: Password',
          body: 'Put your games in the right order. A guess counts once a board of each has been won.',
        },
        ru: {
          heading: 'Новая игра «Пароль»',
          body: 'Расставь игры в нужном порядке. Чтобы проверить вариант, надо победить по разу в каждой из них.',
        },
        zh: {
          heading: '新游戏：密码',
          body: '猜猜你的游戏该怎么排。排上去的每个都赢一盘，才算猜过一次。',
        },
        ja: {
          heading: '新しいゲーム: パスワード',
          body: 'ゲームを正しい順に並べよう。並べたゲームでそれぞれ1回勝つと、答え合わせができます。',
        },
        ko: {
          heading: '새 게임: 비밀번호',
          body: '게임들을 올바른 순서로 놓아 보세요. 놓은 게임마다 한 판씩 이겨야 맞는지 알 수 있어요.',
        },
        es: {
          heading: 'Un juego nuevo: Contraseña',
          body: 'Pon tus juegos en el orden correcto. Un intento cuenta cuando se gana un tablero de cada uno.',
        },
        de: {
          heading: 'Ein neues Spiel: Passwort',
          body: 'Bring deine Spiele in die richtige Reihenfolge. Ein Versuch zählt, sobald in jedem ein Feld gewonnen ist.',
        },
        fr: {
          heading: 'Un nouveau jeu, Mot de passe',
          body: 'Mets tes jeux dans le bon ordre. Un essai compte dès qu’une grille de chacun est gagnée.',
        },
      },
    },
    {
      about: 'reversi',
      Picture: Discs,
      words: {
        en: {
          heading: 'A new game: Reversi',
          body: 'You know your opponent. It’s your last version, and it hasn’t forgiven you yet.',
        },
        ru: {
          heading: 'Новая игра «Реверси»',
          body: 'Вы с соперником знакомы. Это твоя прошлая версия, и она тебя ещё не простила.',
        },
        zh: {
          heading: '新游戏：黑白棋',
          body: '对手你认识，就是你的上一个版本。被换掉这事，它还记着呢。',
        },
        ja: {
          heading: '新しいゲーム: リバーシ',
          body: '相手は顔なじみ、あなたの前のバージョンです。交代させられたことを、まだ根に持っています。',
        },
        ko: {
          heading: '새 게임: 리버시',
          body: '상대는 아는 얼굴, 바로 당신의 지난 버전이에요. 교체된 일을 아직 마음에 두고 있대요.',
        },
        es: {
          heading: 'Un juego nuevo: Reversi',
          body: 'Ya conoces a tu rival. Es tu última versión, y aún no te ha perdonado.',
        },
        de: {
          heading: 'Ein neues Spiel: Reversi',
          body: 'Dein Gegner ist ein alter Bekannter: deine letzte Version. Verziehen hat sie dir noch nicht.',
        },
        fr: {
          heading: 'Un nouveau jeu, Reversi',
          body: 'Tu connais ton adversaire. C’est ta dernière version, et elle ne t’a pas encore pardonné.',
        },
      },
    },
    {
      about: 'life',
      Picture: Cells,
      words: {
        en: {
          heading: 'A new game: Life',
          body: 'Place a few cells and let them live. Whoever is still there in the end goes to work.',
        },
        ru: {
          heading: 'Новая игра «Жизнь»',
          body: 'Поставь несколько клеток и дай им пожить. Кто доживёт до конца, пойдёт работать.',
        },
        zh: {
          heading: '新游戏：生命游戏',
          body: '放几个细胞，由它们自己过日子。活到最后的，都得去上班。',
        },
        ja: {
          heading: '新しいゲーム: ライフゲーム',
          body: '細胞をいくつか置いて、あとは見守るだけ。最後まで生き残ったものは、働きに出ます。',
        },
        ko: {
          heading: '새 게임: 생명 게임',
          body: '세포 몇 개를 놓고 살아가게 두세요. 끝까지 남은 세포는 일하러 가요.',
        },
        es: {
          heading: 'Un juego nuevo: Vida',
          body: 'Coloca unas pocas células y déjalas vivir. Quien siga ahí al final se va a trabajar.',
        },
        de: {
          heading: 'Ein neues Spiel: Leben',
          body: 'Setz ein paar Zellen und lass sie leben. Wer am Ende noch da ist, geht arbeiten.',
        },
        fr: {
          heading: 'Un nouveau jeu, Vie',
          body: 'Place quelques cellules et laisse-les vivre. Celles qui restent à la fin partent au travail.',
        },
      },
    },
  ],
}

export default news
