import type { Language } from '../../src/text/speech.svelte'
export type { Language }

/** Where the game is. */
export const SITE = 'https://teddyhuang.is-a.dev/still-thinking/'

/** What the page of a language says before the game is there. */
interface Words {
  tag: string
  locale: string
  name: string
  kind: string
  description: string
  summary: string
  alt: string
  genre: string[]
  loading: string
  retry: string
  story: string
  terms: string
  code: string
}

export const words: Record<Language, Words> = {
  en: {
    tag: 'en',
    locale: 'en_US',
    name: 'Still Thinking',
    kind: 'idle puzzle game',
    description:
      'AI still thinking? Dig up sand in Minesweeper, then deploy agents to solve puzzles for you. A free idle game for anyone who meant to play just one round.',
    summary: 'AI still thinking? Solve a puzzle. Put your agents to work.',
    alt: 'The words Still Thinking and three dots, above small boards of Minesweeper, 2048 and the Tower of Hanoi',
    genre: ['Idle game', 'Incremental game', 'Puzzle'],
    retry: 'Try again',
    loading: 'Loading',
    story:
      'You came here to play one round of Minesweeper. Now you’ve got a pile of sand and agents solving puzzles for you. How did that happen? Better play one more round.',
    terms:
      'The game runs in your browser and is free, without ads or an account. It needs JavaScript.',
    code: 'Source code',
  },
  zh: {
    tag: 'zh-CN',
    locale: 'zh_CN',
    name: '思考中',
    kind: '放置解谜游戏',
    description:
      'AI 还在思考？先来一局扫雷，挖点沙子，再部署智能体替你解谜。说好只玩一局，怎么连游戏都自动化了？免费的放置解谜游戏，打开网页就能玩。',
    summary: 'AI 还在思考？先解两道题，再让智能体接班。',
    alt: '思考中三个字和三个点，下面是扫雷、2048 和汉诺塔的小棋盘',
    genre: ['放置游戏', '增量游戏', '解谜游戏'],
    retry: '重试',
    loading: '正在载入',
    story:
      '本来只想扫一局雷，结果挖了一堆沙子，还带出了一队会解谜的智能体。都到这儿了，要不再来一局？',
    terms: '游戏在浏览器里运行，免费，没有广告，不用注册。需要开启 JavaScript。',
    code: '源代码',
  },
  ja: {
    tag: 'ja',
    locale: 'ja_JP',
    name: '考え中',
    kind: '放置系パズルゲーム',
    description:
      'AIはまだ考え中？ 待っている間にマインスイーパで砂を掘ろう。エージェントにパズルを任せたら、今度はあなたが休む番。ブラウザで遊べる無料の放置系パズルゲームです。',
    summary: 'AIはまだ考え中？ひとつ解いたら、あとはエージェントにお任せ。',
    alt: '「考え中」の文字と3つの点。その下に、マインスイーパ、2048、ハノイの塔の小さな盤面',
    genre: ['放置ゲーム', 'インクリメンタルゲーム', 'パズル'],
    retry: 'もう一度試す',
    loading: '読み込み中',
    story:
      'マインスイーパを一回だけ遊ぶつもりが、気づけば砂の山。おまけにエージェントたちがせっせとパズルを解いています。こうなったら、もう一回だけ。',
    terms:
      'ゲームはブラウザの中で動きます。無料で、広告も登録もありません。JavaScriptを有効にしてください。',
    code: 'ソースコード',
  },
  ko: {
    tag: 'ko',
    locale: 'ko_KR',
    name: '생각 중',
    kind: '방치형 퍼즐 게임',
    description:
      'AI가 아직 생각 중인가요? 기다리는 동안 지뢰찾기로 모래를 캐고, 퍼즐을 대신 풀어 줄 에이전트를 고용하세요. 브라우저에서 무료로 즐기는 방치형 퍼즐 게임이에요.',
    summary: 'AI가 아직 생각 중인가요? 한 판만 풀고 나머지는 에이전트에게 맡겨요.',
    alt: '생각 중이라는 글자와 점 세 개, 그 아래 지뢰찾기, 2048, 하노이 탑의 작은 판',
    genre: ['방치형 게임', '증분 게임', '퍼즐'],
    retry: '다시 시도',
    loading: '불러오는 중',
    story:
      '분명 지뢰찾기 한 판만 하려고 했는데, 어느새 모래가 산더미예요. 옆에선 에이전트들이 열심히 퍼즐을 풀고 있고요. 이렇게 된 거, 딱 한 판만 더 할까요?',
    terms: '게임은 브라우저에서 실행되고 무료예요. 광고도 가입도 없어요. JavaScript가 필요해요.',
    code: '소스 코드',
  },
  es: {
    tag: 'es',
    locale: 'es_ES',
    name: 'Still Thinking',
    kind: 'juego idle de puzles',
    description:
      '¿Tu IA sigue pensando? Saca arena en el Buscaminas y contrata agentes que resuelvan puzles por ti. Un juego idle gratis para echar «solo una partida».',
    summary: '¿Tu IA sigue pensando? Resuelve un puzle. Tus agentes se encargan del resto.',
    alt: 'Las palabras Still Thinking y tres puntos, sobre pequeños tableros de Buscaminas, 2048 y la torre de Hanói',
    genre: ['Juego idle', 'Juego incremental', 'Puzles'],
    retry: 'Volver a intentar',
    loading: 'Cargando',
    story:
      'Ibas a echar una partida al Buscaminas. Ahora tienes una montaña de arena y un equipo de agentes resolviendo puzles. ¿Cómo has llegado hasta aquí? Venga, una más.',
    terms:
      'El juego funciona en tu navegador y es gratis, sin anuncios ni cuentas. Necesita JavaScript.',
    code: 'Código fuente',
  },
  de: {
    tag: 'de',
    locale: 'de_DE',
    name: 'Still Thinking',
    kind: 'Idle-Puzzlespiel',
    description:
      'Deine KI grübelt noch? Grabe in Minesweeper nach Sand und lass Agenten für dich rätseln. Ein kostenloses Idle-Spiel. Eine Runde geht noch.',
    summary: 'Deine KI grübelt noch? Knack ein Rätsel. Dann sind deine Agenten dran.',
    alt: 'Die Wörter Still Thinking und drei Punkte, über kleinen Feldern von Minesweeper, 2048 und den Türmen von Hanoi',
    genre: ['Idle-Spiel', 'Incremental-Spiel', 'Rätsel'],
    retry: 'Erneut versuchen',
    loading: 'Lädt',
    story:
      'Du wolltest bloß eine Runde Minesweeper spielen. Jetzt sitzt du auf einem Berg Sand und deine Agenten lösen ein Rätsel nach dem anderen. Na gut, eine Runde geht noch.',
    terms:
      'Das Spiel läuft im Browser und ist kostenlos, ohne Werbung und ohne Konto. Es braucht JavaScript.',
    code: 'Quellcode',
  },
  fr: {
    tag: 'fr',
    locale: 'fr_FR',
    name: 'Still Thinking',
    kind: 'jeu de réflexion idle',
    description:
      'Ton IA réfléchit encore ? Déterre du sable au Démineur et recrute des agents pour résoudre les énigmes à ta place. Un jeu idle gratuit pour ta pause.',
    summary: 'Ton IA réfléchit encore ? À toi de jouer, puis à tes agents.',
    alt: 'Les mots Still Thinking et trois points, au-dessus de petites grilles de Démineur, de 2048 et de la tour de Hanoï',
    genre: ['Jeu idle', 'Jeu incrémental', 'Casse-tête'],
    retry: 'Réessayer',
    loading: 'Chargement',
    story:
      'Tu voulais juste faire une partie de Démineur. Te voilà avec une montagne de sable et une équipe d’agents qui enchaînent les énigmes. Allez, une petite dernière.',
    terms:
      'Le jeu tourne dans ton navigateur. Il est gratuit, sans pub et sans compte. Il a besoin de JavaScript.',
    code: 'Code source',
  },
  ru: {
    tag: 'ru',
    locale: 'ru_RU',
    name: 'Всё ещё думает',
    kind: 'головоломки с автоматизацией',
    description:
      'ИИ всё ещё думает? Добудь песок в «Сапёре» и найми агентов, чтобы они решали головоломки за тебя. Бесплатная игра для тех, кто собирался сыграть одну партию.',
    summary: 'ИИ всё ещё думает? Реши задачку. Дальше пусть потеют агенты.',
    alt: 'Надпись «Всё ещё думает» и три точки над миниатюрными полями «Сапёра», 2048 и Ханойской башней',
    genre: ['Игра с автоматизацией', 'Инкрементальная игра', 'Головоломка'],
    retry: 'Ещё раз',
    loading: 'Загрузка',
    story:
      'В планах была одна партия в «Сапёра». Откуда тогда эта гора песка и целая команда агентов, которые решают за тебя головоломки? Надо бы разобраться. Ещё одну партию?',
    terms:
      'Бесплатная игра прямо в браузере. Без рекламы и регистрации. Для игры нужен JavaScript.',
    code: 'Исходный код',
  },
}

export const languages = Object.keys(words) as Language[]

/** English is at the top, and the others are in folders. */
export const folder = (language: Language) => (language === 'en' ? '' : `${language}/`)
