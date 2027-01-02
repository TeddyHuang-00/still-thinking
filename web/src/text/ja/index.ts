import type { Play } from '../../engine/games'
import type { GameId, SaveProblem } from '../../engine/protocol'
import type { Effect, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: '盤面で負けると半分が吹き飛ぶよ。',
  sudoku: '1問しくじると、しれっと半分になります。',
  nonogram: '1枚しくじると半分に。芸術の世界は厳しいのです。',
}

const games: Record<Play, string> = {
  mines: 'マインスイーパ',
  merge: '2048',
  tower: 'ハノイ',
  snake: 'スネーク',
  sudoku: 'ナンプレ',
  pipes: 'パイプ',
  nonogram: 'ノノグラム',
  arrows: '矢印',
  password: 'パスワード',
  reversi: 'リバーシ',
  life: 'ライフゲーム',
}

const places: Record<Play, string> = {
  mines: '採石場',
  merge: '精錬所',
  tower: '半導体工場',
  snake: '発電所',
  sudoku: '図書館',
  pipes: '交換局',
  nonogram: '暗室',
  arrows: '管制室',
  password: '資料室',
  reversi: '闘技場',
  life: '温室',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable:
    'セーブの更新に必要なファイルを読み込めませんでした。接続を確認してもう一度お試しください',
  notASave: 'この文字列はセーブデータではありません',
  damaged: 'セーブデータが壊れています',
  tooOld: 'セーブデータが古すぎて、このバージョンでは開けません',
  storage:
    'ブラウザでバックアップ設定を変更できませんでした。空き容量を確認して、もう一度お試しください',
  tooNew: 'セーブデータは、もっと新しいバージョンのものです',
}

const words: Text = {
  style: {
    names: { digits: 4, all: [...'万億兆京垓秭穣溝澗正載極'] },
    units: ['日', '時間', '分', '秒'],
    gap: '',
  },
  title: '考え中',
  kind: '放置系パズルゲーム',
  about: ['AIはまだ考え中？', 'ひとつ解いたら、あとはエージェントにお任せ。'],
  records: '記録',
  pages: 'ページ',
  loading: '考え中',
  notSaving:
    '今はブラウザに保存できません。閉じる前に、メニューのセーブ画面からコピーをダウンロードしてください。',
  elsewhere: {
    heading: '別のタブで開いています',
    body: '進みがずれないように、一度に遊べるのはひとつのタブだけです。',
    action: 'こちらで遊ぶ',
  },
  unreadable: {
    confirm: 'このセーブを上書きする',
    heading: 'セーブデータを開けませんでした',
    body: (problem) =>
      `${problems[problem]}。まだ何も変えていません。新しいゲームを始めると上書きされるので、残したいときはコピーしておいてください。`,
    copy: 'セーブデータをコピー',
    startOver: '新しいゲームを始める',
  },
  crashed: {
    heading: 'ゲームが止まりました',
    body: '再読み込みで最後のセーブから続けられます。直前の操作は保存されていないかもしれません。',
    action: '再読み込み',
  },
  missing: {
    retry: 'もう一度試す',
    heading: 'ページが届きませんでした',
    body: '接続を確認して、もう一度お試しください。',
    action: '再読み込み',
  },
  update: {
    heading: '新しいバージョン',
    body: 'ゲームの新しいバージョンがあります。進みはそのまま引き継がれます。',
    action: '更新する',
    later: 'あとで',
  },
  menu: {
    report: 'フィードバック',
    open: 'メニュー',
    close: '閉じる',
    language: '言語',
    mute: '音を消す',
    unmute: '音を出す',
    copied: (file, at) => `${file}にコピー済み、${at}`,
    notCopied: (file) => `${file}にコピーできていません`,
  },
  fetching: {
    theme: 'テーマを取得中',
    failed: 'テーマが届きませんでした。オフラインですか？',
  },
  games,
  place: (game, number) => `${places[game]} #${number}`,
  lead: (name) => `${name}。`,
  within: (name) => name,
  discard: {
    question: '途中の盤面を捨てますか？',
    confirm: '捨てる',
    cancel: '続ける',
  },
  next: { board: (label) => `次は${label}`, now: '今すぐ' },
  stock: {
    ore: '砂',
    alloy: 'シリコン',
    hours: 'チップ',
    charge: '電力',
    insight: 'トークン',
    flow: '帯域',
    plates: 'ピクセル',
    signals: '信号',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/秒`),
  amount,
  price,
  shop: {
    see: (name) => `最初の強化「${name}」へ`,
    quartz: '砂も出世しました！',
    tools: '道具',
    numbers: 'アップグレード',
    owned: '使用中',
    more: (tools) => `あと${tools}件を表示`,
    fewer: '表示を減らす',
    affordable: (n) => `今買えるのは${n}個`,
    again: '復元',
    free: '無料',
    level: (level, highest) =>
      highest === null || highest > 6 ? `レベル ${level}` : `${level} / ${highest}`,
    soon: (seconds) => `あと${duration(seconds)}`,
    buyAll: (things) => `すべて承認（${things}）`,
    queue: {
      heading: 'キュー',
      remove: (name, game) => `キューから外す: ${name}、${game}`,
      listed: (tool) => (tool ? '順番待ち' : '買い続ける'),
    },
  },
  bots: {
    heading: (bots) => `エージェント ${bots}体`,
    shift: (seconds) =>
      seconds === null ? '留守中の制限なし' : `留守中は最長${duration(seconds)}`,
    waiting: '砂を待っています',
    boards: 'あなたと同じ盤面で勤務中',
    merging: '新しい盤面のための砂',
    mergingOptions: { yes: '使ってよい', no: '取っておく' },
    momentum: (multiplier) => `ウォームキャッシュ ×${times(multiplier)}`,
    example: (multiplier) => `あなたの道具から学習 ×${times(multiplier)}`,
    main: (multiplier) => `パイプライン ×${times(multiplier)}`,
    trained: (seconds) => `あなたに教わった効果 あと${duration(seconds)}`,
  },
  howTo: {
    open: '遊び方',
    close: '遊ぶ',
    tools: '持っている道具',
    mines: {
      cards: [
        '安全なマスを全部掘ると砂がもらえる。地雷を踏んでも掘った分は手に入るよ。',
        '数字はまわりの地雷の数。斜めも数えるよ。',
        '旗はお好みで。どの盤面も当てずっぽうに頼らず解けるよ。',
      ],
      mouse: [
        ['クリック', '選んだ道具を使う'],
        ['右クリック', '旗'],
      ],
      keys: [
        ['←↑↓→', '移動'],
        ['Enter', '選んだ道具を使う'],
        ['F', '旗'],
        ['N', '新しい盤面'],
      ],
      touch: [
        ['タップ', '選んだ道具を使う'],
        ['長押し', '「掘る」なら旗、それ以外は掘る'],
      ],
    },
  },
  tip: {
    close: 'わかった',
    places: { above: '上', below: '下', left: '左', right: '右', near: 'このページ' },
  },
  noHelp: {
    label: 'アシストなし',
    note: 'この盤面を見ている間だけ有効です。別のゲームに移ったりタブを離れたりすると、オンにしている助っ人が引き継ぎます。オフライン中もいつもどおり進みます。',
    off: 'ヒント、特殊ツール、ミスの救済はオフです。開始時のボーナスは次の盤面からなくなります。',
    tower: '最初から円盤を1枚ずつ運びます。盤面を離れると単独チャレンジは終了します。',
    paused: '「アシストなし」の間はお休みです。',
    fresh: '最初から始める',
  },
  helper: 'コパイロット',
  power: {
    plugHand: '自分の盤面に給電',
    plugCrew: 'このエージェントに給電',
    hand: (voltage, takes) => `報酬 ×${times(voltage)}。スネークの電力の${takes * 100}%を使う`,
    crew: (voltage, takes) => `速さ ×${times(voltage)}。スネークの電力の${takes * 100}%を使う`,
    surge: (pay) => `ターボ ×${times(pay)}`,
    forCharge: '電力で',
    left: (seconds) => `あと${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds}秒` : `${seconds / 60}分`),
    price,
    charge: ' 電力',
    balanced: 'ロードバランサーにおまかせ',
  },
  gained: (name, value) => `${name} +${amount(value)}`,
  chips: {
    pay: (by) => ({
      label: `報酬 ×${times(by)}`,
      about: 'あなたの盤面の報酬です。アップグレードとエージェントで増えます。',
    }),
    streak: (wins, risky) => ({
      label: `連勝ポイント ${wins}`,
      about: `連勝ポイントが1増えるごとに、あなたの盤面の報酬が5%増えます。${(risky && halves[risky]) ?? 'ここでは何があっても減りません。どうぞごゆっくり。'}`,
    }),
    focus: (seconds) => ({
      label: `新鮮なコンテキスト ${duration(seconds)}`,
      about: 'よく休めました。このあいだ、あなたの盤面の報酬は ×4です。',
    }),
    eraser: (erasers) => ({
      label: `消しゴム ${erasers}個`,
      about: 'この盤面であと何回ミスを消せるか。消した分は報酬も減りません。',
    }),
    fuse: (fuses) => ({
      label: `信管 ${fuses}個`,
      about: '信管が残っていれば、地雷を踏むたびに1本使って旗に変えます。',
    }),
    combo: (by) => ({
      label: `コンボ ×${times(by)}`,
      about: 'くっつく手で上がり、最大 ×3です。くっつかない手で半分になります。',
    }),
    rescue: (rescues) => ({
      label: `掃除 ${rescues}回`,
      about:
        '手詰まりになると1回分を使って小さいタイルを消します。手を戻せるのはそこから先だけです。',
    }),
    stars: (highest) => ({
      label: `星は${highest}まで`,
      about:
        '星がくっつくのは、この数までです。それより上は高嶺の花。星どうしはライバルなので、くっつきません。',
    }),
    flawless: (by) => ({
      label: `完璧 ×${times(by)}`,
      about:
        '目標手数以内なら次の塔のボーナスが最大 ×3 まで上がる。目標を超えて完成するとリセット。',
    }),
    twist: (name, about) => ({ label: `バグ: ${name}`, about }),
    easel: { label: '記憶', about: 'この絵を仕上げれば、もう忘れません。' },
    patches: (tiles) => ({
      label: `パッチ ${tiles}枚`,
      about: 'この枚数まで水が届かなくてもクリアできます。',
    }),
    grace: (taps) => ({
      label: `ソフトフェイル ${taps}回`,
      about: 'この盤面で、ふさがれた矢印を押しても連鎖が切れない残り回数です。',
    }),
    solved: (boards) => ({
      label: `${count(boards)}面クリア`,
      about: 'これまでの全バージョンでクリアした盤面の数です。コパイロットが解いた分も含みます。',
    }),
    best: (tile) => ({
      label: `最高 ${tile}`,
      about: 'これまでに作ったいちばん大きなタイルです。',
    }),
    longest: (bites) => ({
      label: `最高 ${bites}口`,
      about: '1プレイで食べた、いちばん多い数です。',
    }),
    brakes: (stops) => ({
      label: `ブレークポイント ${stops}回`,
      about: 'ぶつかる直前に止まれる残り回数です。次のプレイで元に戻ります。',
    }),
    skins: (skins) => ({
      label: `復旧 ${skins}回`,
      about: '今回あと何回復旧できるか。動けるまで尻尾が短くなっても、ひと口の報酬は変わりません。',
    }),
  },
  away: {
    heading: '留守のあいだに',
    about: (seconds, worked) =>
      worked < seconds
        ? `${duration(seconds)}留守にしていました。エージェントはそのうち${duration(worked)}働きました。`
        : `${duration(seconds)}留守にしていました。エージェントはずっと働いていました。`,
    before: '購入・リセット前の収支',
    spent: (sand) =>
      `エージェントが2048の新しい盤面に砂を${amount(sand)}使いました。上の数字からは差し引いてあります。`,
    bought: '代わりに買ったもの',
    versions: (versions) => `そのあいだに、新しいバージョンが${versions}つ始まりました。`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: '続ける',
  },
  mines: {
    haul: (ore) => `収穫: 砂 ${amount(ore)}`,
    bank: (ore) => `砂 ${amount(ore)}を確定`,
    next: (bonus) => `次の盤面の報酬 ×${times(bonus)}`,
    fresh: '好きな所を掘ろう。最初のひと掘りは安全。',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `旗が多すぎる · ${flags}/${mines}`
        : `安全なマスは残り${safe}マス · 旗 ${flags}/${mines}`,
    won: 'クリア！',
    lost: '地雷でした。',
    stamp: 'クリア',
    size: '盤面のサイズ',
    sizes: { small: '小', medium: '中', large: '大', huge: '特大', expert: '上級' },
    density: '地雷',
    densities: { few: '少なめ', usual: 'ふつう', many: '多め' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: '道具',
    tools: { dig: '掘る', flag: '旗' },
    blast: (left) => `爆破（${left}）`,
    newBoard: '新しい盤面',
    board: (width, height) => `マインスイーパの盤面、${width} × ${height}`,
    square: (row, column, contents) => `${row}行${column}列、${contents}`,
    contents: {
      covered: '未開',
      glitter: '未開の水晶',
      flag: '旗',
      mine: '地雷',
      exploded: '踏んだ地雷',
      wrongFlag: '間違った旗',
      open: (near) => (near === 0 ? '何もない' : `${near}`),
    },
  },
  twists: {
    mines: { name: '範囲チェックなし', about: '向かい合う端がつながり、数字もまたいで数えます。' },
    merge: { name: 'ダブルクリック', about: 'すべらせるたびに、新しいタイルがふたつ出ます。' },
    tower: { name: '短いケーブル', about: '円盤は隣の杭にしか動きません。' },
    snake: {
      name: '符号ミス',
      about:
        '食べると頭と尻尾が入れ替わる。尻尾の先に逃げ道がないときはそのまま。前がすぐに詰まると一時停止するよ。',
    },
    sudoku: { name: '仕様追加', about: '2本の対角線にも、どの数字も1回ずつ入ります。' },
    pipes: { name: 'ループバック', about: '左右の端がつながる。上下の端は行き止まりのまま。' },
    nonogram: {
      name: '欠損データ',
      about: '「？」はヒントが隠れている印。ゼロとは限らないので、ほかのヒントを使おう。',
    },
    arrows: { name: 'デッドロック', about: '2本ひと組の矢印があり、いっしょにしか飛びません。' },
  },
  steps: {
    page: '学習',
    edition: (number) => `バージョン ${number}`,
    newEdition: '新バージョンを学習',
    volume: (number) => `第${number}世代`,
    newVolume: (number) => `第${number}世代に引き継ぐ`,
  },
  copied: 'コピーしました',
  copyFailed: 'ブラウザがコピーを許可しませんでした',
}

export default words
