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

export type Language = 'en' | 'zh' | 'ja' | 'ko' | 'es' | 'de' | 'fr'

export const words: Record<Language, Words> = {
  en: {
    tag: 'en',
    locale: 'en_US',
    name: 'Still Thinking',
    kind: 'idle puzzle game',
    description:
      'A free idle and incremental puzzle game for while your AI is still thinking. Dig for sand in Minesweeper, then deploy agents that solve the puzzles for you.',
    summary: 'Small puzzles for while the AI thinks. Solve them by hand, or deploy agents that do.',
    alt: 'The words Still Thinking and three dots, above small boards of Minesweeper, 2048 and the Tower of Hanoi',
    genre: ['Idle game', 'Incremental game', 'Puzzle'],
    retry: 'Try again',
    loading: 'Loading',
    story:
      'It starts with Minesweeper and a handful of sand. Solve the puzzles by hand, or deploy agents that do. What comes of it, and which puzzles follow, is for you to find out.',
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
      'AI 还在思考？来解几道小谜题。从扫雷挖沙子开始，自己动手，或者部署智能体替你解。免费的放置增量游戏，打开网页就能玩，没有广告，不用注册。',
    summary: 'AI 思考的时候，来解几道小谜题。自己动手，或者让智能体替你解。',
    alt: '思考中三个字和三个点，下面是扫雷、2048 和汉诺塔的小棋盘',
    genre: ['放置游戏', '增量游戏', '解谜游戏'],
    retry: '重试',
    loading: '正在载入',
    story:
      '从扫雷和一把沙子开始。自己动手解谜，或者部署智能体替你解。这些沙子会变成什么，后面还有哪些谜题，等你自己来发现。',
    terms: '游戏在浏览器里运行，免费，没有广告，不用注册。需要开启 JavaScript。',
    code: '源代码',
  },
  ja: {
    tag: 'ja',
    locale: 'ja_JP',
    name: '考え中',
    kind: '放置系パズルゲーム',
    description:
      'AIはまだ考え中？ そのあいだに小さなパズルをどうぞ。マインスイーパで砂を掘ることから始めて、自分で解くか、エージェントに任せるか。無料の放置系インクリメンタルゲームです。ブラウザだけで遊べて、広告も登録もありません。',
    summary:
      'AIが考えているあいだに、小さなパズルを。自分で解いても、エージェントに任せてもかまいません。',
    alt: '「考え中」の文字と3つの点。その下に、マインスイーパ、2048、ハノイの塔の小さな盤面',
    genre: ['放置ゲーム', 'インクリメンタルゲーム', 'パズル'],
    retry: 'もう一度試す',
    loading: '読み込み中',
    story:
      'マインスイーパとひと握りの砂から始まります。パズルは自分で解いても、エージェントに任せてもかまいません。砂が何になり、次にどんなパズルが現れるかは、自分の目で確かめてください。',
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
      'AI가 아직 생각 중인가요? 그동안 작은 퍼즐을 풀어 보세요. 지뢰찾기에서 모래를 캐는 것부터 시작해, 직접 풀거나 에이전트에게 맡길 수 있어요. 광고도 가입도 없이 브라우저에서 바로 즐기는 무료 방치형 게임이에요.',
    summary: 'AI가 생각하는 동안 작은 퍼즐을 풀어 보세요. 직접 풀어도, 에이전트에게 맡겨도 돼요.',
    alt: '생각 중이라는 글자와 점 세 개, 그 아래 지뢰찾기, 2048, 하노이 탑의 작은 판',
    genre: ['방치형 게임', '증분 게임', '퍼즐'],
    retry: '다시 시도',
    loading: '불러오는 중',
    story:
      '지뢰찾기와 모래 한 줌으로 시작해요. 퍼즐은 직접 풀어도 되고, 에이전트에게 맡겨도 돼요. 모래가 무엇이 되고 다음에 어떤 퍼즐이 나올지는 직접 알아보세요.',
    terms: '게임은 브라우저에서 실행되고 무료예요. 광고도 가입도 없어요. JavaScript가 필요해요.',
    code: '소스 코드',
  },
  es: {
    tag: 'es',
    locale: 'es_ES',
    name: 'Still Thinking',
    kind: 'juego idle de puzles',
    description:
      'Un juego idle de puzles, gratis, para cuando tu IA sigue pensando. Saca arena en el Buscaminas y despliega agentes que resuelvan los puzles por ti.',
    summary:
      'Pequeños puzles para cuando la IA piensa. Resuélvelos a mano, o despliega agentes que lo hagan.',
    alt: 'Las palabras Still Thinking y tres puntos, sobre pequeños tableros de Buscaminas, 2048 y la torre de Hanói',
    genre: ['Juego idle', 'Juego incremental', 'Puzles'],
    retry: 'Volver a intentar',
    loading: 'Cargando',
    story:
      'Empieza con el Buscaminas y un puñado de arena. Resuelve los puzles a mano, o despliega agentes que lo hagan. En qué se convierte la arena y qué puzles vienen después, te toca descubrirlo.',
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
      'Ein kostenloses Idle-Spiel voller Rätsel, solange deine KI noch nachdenkt. Grab bei Minesweeper nach Sand, und lass dann Agenten für dich weiterlösen.',
    summary:
      'Kleine Rätsel für die Zeit, in der die KI nachdenkt. Löse sie von Hand, oder starte Agenten, die das tun.',
    alt: 'Die Wörter Still Thinking und drei Punkte, über kleinen Feldern von Minesweeper, 2048 und den Türmen von Hanoi',
    genre: ['Idle-Spiel', 'Incremental-Spiel', 'Rätsel'],
    retry: 'Erneut versuchen',
    loading: 'Lädt',
    story:
      'Es beginnt mit Minesweeper und einer Handvoll Sand. Löse die Rätsel von Hand, oder starte Agenten, die das tun. Was daraus wird und welche Rätsel folgen, findest du selbst heraus.',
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
      'Un jeu idle de casse-têtes, gratuit, pour quand ton IA réfléchit encore. Creuse du sable au Démineur, puis déploie des agents qui résolvent les grilles.',
    summary:
      'Des petits casse-têtes pendant que l’IA réfléchit. Résous-les à la main, ou déploie des agents qui s’en chargent.',
    alt: 'Les mots Still Thinking et trois points, au-dessus de petites grilles de Démineur, de 2048 et de la tour de Hanoï',
    genre: ['Jeu idle', 'Jeu incrémental', 'Casse-tête'],
    retry: 'Réessayer',
    loading: 'Chargement',
    story:
      'Tout commence par le Démineur et une poignée de sable. Résous les casse-têtes à la main, ou déploie des agents qui s’en chargent. Ce que deviendra le sable, et quels casse-têtes suivront, à toi de le découvrir.',
    terms:
      'Le jeu tourne dans ton navigateur. Il est gratuit, sans pub et sans compte. Il a besoin de JavaScript.',
    code: 'Code source',
  },
}

export const languages = Object.keys(words) as Language[]

/** English is at the top, and the others are in folders. */
export const folder = (language: Language) => (language === 'en' ? '' : `${language}/`)
