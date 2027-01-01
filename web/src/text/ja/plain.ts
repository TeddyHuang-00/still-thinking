import type { Plain } from '../plain'
import { count, duration, times } from '../format'
import { multiplies } from '.'

const robot = { name: 'ロボットを呼ぶ' }
const next = { name: '休みなし' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]) =>
  (now: number) =>
    each[now] ?? ''

/** Japanese for those who have never written a line of code. */
const words: Plain = {
  words: [
    [/リセットは各バージョンで1回だけです。/g, 'リセットは各ラウンドで1回だけです。'],
    [/エージェント/g, 'ロボット'],
    [/コパイロット/g, 'お手伝い'],
    [/フック/g, 'しかけ'],
    [/パイプライン/g, '流れ作業'],
    [/パラメータ/g, 'ポイント'],
    [/トークン/g, 'ひらめき'],
    [/帯域/g, '水'],
    [/キュー/g, '買い物メモ'],
    [/ターボ/g, '全力モード'],
    [/半導体工場/g, 'チップ工場'],
    [/交換局/g, 'ポンプ場'],
    [/前のバージョン/g, '前のラウンド'],
    [/バージョン(\d+)/g, '第$1ラウンドのロボット'],
  ],
  text: {
    steps: {
      page: '成長',
      edition: (number) => `第${number}ラウンド`,
      newEdition: '新しいラウンドを始める',
    },
    stock: { flow: '水' },
    shop: {
      buyAll: (things) => `すべて買う（${things}）`,
      upgrades: {
        minesCrew: robot,
        mergeCrew: robot,
        towerCrew: robot,
        snakeCrew: robot,
        sudokuCrew: robot,
        pipesCrew: robot,
        nonogramCrew: robot,
        arrowsCrew: robot,
        minesNext: next,
        mergeNext: next,
        towerNext: next,
        snakeNext: next,
        sudokuNext: next,
        pipesNext: next,
        nonogramNext: next,
        arrowsNext: next,
        mergeRescue: { name: '大掃除' },
        towerGrip: { name: 'まとめ持ち' },
        towerLoose: { name: '特別ルール' },
        snakeYield: { name: '大きな電池' },
        snakeBrake: { name: '急ブレーキ' },
        snakeSkin: { name: '丈夫な皮' },
        snakeOpen: { name: '壁なし' },
        snakeReach: { name: '長い舌' },
        nights: { name: '夜勤' },
        overtime: { name: '新しい電池' },
        calendar: { name: '黄金時代' },
        habits: {
          name: '荷造り済み',
          tip: 'これからはどのラウンドでも、足りしだい道具が戻ります。これはずっと残ります。',
        },
        sudokuYield: { name: 'さえた頭' },
        sudokuLast: { name: '最後の1マス' },
        sudokuDominoes: { name: 'ドミノ倒し' },
        sudokuStamp: { name: 'はんこ' },
        studyLines: { name: '集中' },
        studyPairs: { name: '見直し' },
        studyWings: { name: '先読み' },
        studyPractice: { name: '器用な指' },
        studyTempo: { name: 'てきぱきお手伝い' },
        studyOffices: { name: '人手を増やす' },
        studyShifts: { name: '油をさす' },
        studyReviews: { name: '経験を生かす' },
        pipesTurn: { name: '両回り' },
        pipesSnug: { name: 'ぴったりはまる' },
        pipesWorks: { name: '大きな水道' },
        pipesThrift: { name: '省エネ' },
        pipesPressure: { name: '一気に放水' },
        nonogramYield: { name: '細い筆' },
        nonogramLines: { name: 'そろえてごほうび' },
        nonogramRunning: { name: '流れる絵の具' },
        nonogramStart: { name: '下描き' },
        arrowsYield: { name: '大きな合図' },
        arrowsTrace: { name: '見通しよし' },
        arrowsFlush: { name: 'みんないっしょに' },
        arrowsGrace: { name: 'おまけの失敗' },
        arrowsChain: { name: '長い連鎖' },
        arrowsBuffer: { name: 'もう一度チャンス' },
        arrowsForce: { name: 'ひと押し' },
        hookEffects: {
          name: '新しい芸',
          effect: levels(
            'しかけでロボットを残業させる',
            'しかけで全力モードを始める',
            'しかけで買い物をする',
            'しかけで元気を取り戻す',
            'しかけで新しいラウンドを始める',
          ),
        },
        hookEvents: {
          name: 'よく聞く耳',
          effect: levels(
            'しかけがロボットの勝ちに気づく',
            'しかけが5連勝に気づく',
            'しかけが全力モードに気づく',
            'しかけが買い物に気づく',
            'しかけがあなたの帰りに気づく',
            'しかけが新しいラウンドに気づく',
          ),
        },
        hookGain: { name: '強いしかけ', effect: multiplies('すべてのしかけ') },
        hookRelay: { name: '連鎖反応' },
        mainStrength: { name: 'チームワーク' },
        reversiHint: { effect: () => 'あなたのロボットならどこに置くかを示す' },
        reversiHelper: { effect: () => 'あなたのロボットがひとりで打つ' },
      },
    },
    bots: {
      momentum: (multiplier) => `体が温まった ×${times(multiplier)}`,
      trained: (seconds) => `あなたに教わった効果 あと${duration(seconds)}`,
    },
    power: { balanced: 'いちばんもうかる所へ自動で回る' },
    chips: {
      focus: (seconds) => ({
        label: `元気いっぱい ${duration(seconds)}`,
        about: 'よく休めました。このあいだ、あなたの盤面の報酬は ×4です。',
      }),
      twist: (name, about) => ({ label: `くせ: ${name}`, about }),
      grace: (taps) => ({
        label: `おまけ ${taps}回`,
        about: 'この盤面で、ふさがれた矢印を押しても連鎖が切れない残り回数です。',
      }),
      solved: (boards) => ({
        label: `${count(boards)}面クリア`,
        about: 'これまでの全ラウンドでクリアした盤面の数です。お手伝いが解いた分も含みます。',
      }),
      brakes: (stops) => ({
        label: `ブレーキ ${stops}回`,
        about: 'ぶつかる直前に止まれる残り回数です。次のプレイで元に戻ります。',
      }),
      skins: (skins) => ({
        label: `予備の命 ${skins}個`,
        about:
          '今回あと何回復旧できるか。動けるまで尻尾が短くなっても、ひと口の報酬は変わりません。',
      }),
    },
    away: {
      versions: (versions) => `そのあいだに、新しいラウンドが${versions}回始まりました。`,
    },
    twists: {
      mines: { name: '端がない' },
      merge: { name: 'ふたつずつ' },
      tower: { name: '小さな一歩' },
      snake: { name: 'あべこべ' },
      sudoku: { name: 'もうひとつのルール' },
      pipes: { name: 'ぐるっと裏側' },
      nonogram: { name: 'なくした手がかり' },
      arrows: { name: '大の仲良し' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}、あなたのロボットならここ`,
      duel: (version) =>
        `第${version}ラウンドのロボット対前のラウンドのロボット。いつでも代われます。`,
    },
    tower: { loose: (left) => `特別ルール ${left}回` },
    arrows: { tools: { force: (left) => `ひと押し（${left}）` } },
    hooks: {
      events: { edition: '新しいラウンドが始まる' },
      effects: { focus: '元気を取り戻す', edition: '新しいラウンドを始める' },
      brings: { focus: (seconds) => `元気いっぱい${duration(seconds)}` },
      write: 'しかけを作る',
    },
    research: {
      branches: { 0: { name: '考える' }, 1: { name: '手ざわり' }, 2: { name: 'ロボット' } },
    },
    progress: {
      branches: {
        0: { name: '便利' },
        1: { name: '自分の手で' },
        2: { name: 'おまかせ' },
        3: { name: 'いっしょに' },
      },
      talent: {
        rested: { name: 'よく休む' },
        nerve: { name: '命綱' },
        secondNature: {
          name: 'もう一度',
          about: '信管、ハンマー、ブレーキなどが、盤面ごとにもう1回使える。',
        },
        virtuoso: { name: '絶好調' },
        momentum: { name: '準備運動' },
        nightShift: { name: '夜型' },
        foreman: { name: 'おこづかい' },
        longHaul: { name: '徹夜', about: 'ロボットが1日かけて ×13まで温まり続ける。' },
        apprentices: { name: 'お手本' },
        sharedNotes: { name: 'メモの共有' },
        rounds: { name: '気分転換' },
        openLessons: {
          name: '公開授業',
          about: 'あなたが勝つと、全ゲームのロボットに教えられる。',
        },
        growth: { name: 'ステップアップ' },
        bulk: { name: 'すべて買う' },
        routine: {
          name: 'いつもの',
          about: 'サイズ、給電、買い物メモが、新しいラウンドでも戻る。',
        },
        finish: { name: 'ラストスパート' },
        reflex: { name: 'ひらめきの火花' },
        opening: { name: '助走' },
        balance: { name: 'やりくり上手' },
        printer: {
          name: '寝ているあいだに',
          about:
            '留守中か、放置して10分たつと、ポイントが2倍以上になるたびに新しいラウンドを自動で開始。世代交代の目標で止まる。',
        },
        buyer: { name: '衝動買い' },
        headStart: { name: 'おかえり' },
        diploma: { name: '身についた知恵' },
      },
    },
    volume: {
      about: '特性をひとつ永遠に受け継ぎ、くせをひとつ残します。',
      twist: (pay, later) =>
        `残すくせを選びましょう。もう直りません。そのゲームの報酬は、次のくせまで ×${times(pay)}、それからは ×${times(later)}。`,
      noTwist: 'どのゲームにもくせがあります。これ以上はくせだらけにできません。',
      stays: '記憶、シール、受け継いだ特性とくせは残ります。',
      current: 'くせ',
      perks: {
        keepsakes: { name: '形見', about: '新しいラウンドでも道具が残る。' },
        openDoors: { name: '開いた扉' },
        masters: { name: '生まれつきの名人' },
        guild: { name: '大所帯' },
        inForm: { name: 'いつも絶好調', about: 'あなたはいつも元気で、ロボットはいつも温か。' },
        renown: { name: '2倍の名声' },
        echo: { name: 'こだま' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'ロボットを呼ぶ。' },
      shipIt: { how: '新しいラウンドを始める。' },
      speedrun: { how: 'ラウンドを10分以内に終える。' },
      allOfThem: { how: 'ひとつのラウンドで7つのゲームを解く。' },
      ifThisThenThat: { how: 'しかけを作る。' },
      boomer: { how: 'リバーシで前のラウンドのロボットに勝つ。' },
      groundhogDay: { how: '新しいラウンドを100回始める。' },
      plotTwist: { how: 'すべてのくせで世代を終える。' },
      fridayDeploy: { how: '金曜日に新しいラウンドを始める。' },
      tableFlip: { how: 'ほとんど増えないのに新しいラウンドを始める。' },
    },
    sheets: { 0: { perk: 'どのラウンドも砂5,000から始まる。' } },
    figures: {
      spans: { edition: 'このラウンド' },
      quickest: '最速のラウンド',
      first: 'ラウンド',
      editions: 'この世代のラウンド',
      finished: (editions) => `これまでに終えたラウンド ${count(editions)}`,
    },
  },
  menu: {
    story:
      '答えを待っているすべての人へ。AIが考えているあいだに、パズルをいくつかどうぞ。ロボットに任せてもかまいません。',
    save: { versus: { parameters: 'ポイント', version: 'ラウンド' } },
  },
}

export default words
