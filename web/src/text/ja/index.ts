import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`
const crew: Effect = (now, next) =>
  now === 0 ? '別の盤面で代わりにプレイ' : `エージェント ${now} → ${next}体`
const pace: Effect = (now, next) => `毎秒 ${times(now)} → ${times(next)}手`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const every = (moves: number) =>
  moves < 1 ? `${times(1 / moves)}秒に1手` : `毎秒${times(moves)}手`

const crewName = 'エージェントをデプロイ'
const paceName = 'エージェント高速化'
const smarter = 'エージェントが賢くなりました。コパイロットも同じことを覚えます。'

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: '盤面で負けると半分が吹き飛ぶよ。',
  sudoku: '1問しくじると、しれっと半分になります。',
  nonogram: '1枚しくじると半分に。芸術の世界は厳しいのです。',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: '高純度の珪砂', effect: multiplies('砂') },
  minesCrew: { name: crewName, effect: crew },
  minesPace: { name: paceName, effect: pace },
  minesLogic: {
    name: '論理を教える',
    effect: levels(
      'エージェントが数字をひとつずつ読む',
      'エージェントがふたつの数字を見比べる',
      'エージェントがいちばん安全な所に賭ける',
    ),
    tip: smarter,
  },
  minesChord: {
    name: 'まとめ掘り',
    effect: () => '数字のまわりを一度に掘る',
    tip: 'まわりの旗の数が数字と合ったら、その数字を掘って一気に開けよう。旗の位置を間違えるとドカン！',
  },
  minesFlags: {
    name: '自動フラグ',
    effect: () => '明らかな地雷に、ひとりでに旗が立つ',
    tip: '数字のまわりに地雷しか残っていなければ、旗は自動で立ちます。',
  },
  minesChain: {
    name: '連鎖',
    effect: () => '続けて勝つと報酬が最大 ×3',
    tip: '収穫の確定は次の盤面を掘り始める前に。負けると収穫を失うかも。途中でやめても連勝が途切れるだけ。',
  },
  minesPlots: {
    name: '広い盤面',
    effect: levels(
      '中サイズ。エージェントも使える',
      '大サイズ。エージェントも使える',
      '特大サイズ。エージェントも使える',
      '上級: 16 × 30。エージェントも使える',
    ),
    tip: (at) => `サイズは${at}で選べます。エージェントのサイズは別に選べます。`,
  },
  minesFuse: {
    name: '予備の信管',
    effect: (_, next) => `盤面ごとに地雷を${next}回まで耐える`,
    tip: '地雷を踏んでも旗に変わります。新しい盤面でまた使えます。',
  },
  minesOpening: {
    name: '好スタート',
    effect: (_, next) => `最初から${next}か所が開いている`,
    tip: 'これからは、新しい盤面の一部が最初から開いています。',
  },
  minesSweep: {
    name: '自動掘り',
    effect: () => '明らかに安全なマスがひとりでに開く',
    tip: '数字ひとつで分かることは自動で進みます。難しいところは、あなたの出番です。',
  },
  minesHelper: {
    name: 'コパイロット',
    effect: (_, next) => `確実な手を代わりに打つ。${every(next)}`,
    tip: 'このページを開いているあいだ、あなたの盤面を進めます。エージェントと同じことを知っています。',
  },
  minesVeins: {
    name: '水晶',
    effect: (_, next) => `盤面ごとに水晶${next}個。その場で報酬になる`,
    tip: '水晶はきらきら光ります。安全なマスで、掘ればすぐ報酬になります。',
  },
  minesBlast: {
    name: 'ダイナマイト',
    effect: (_, next) => `3 × 3マスを爆破。盤面ごとに${next}回`,
    tip: '3 × 3 マスの安全な所を掘り、地雷には旗を立てる。最初のひと掘りは普通に掘るだけ。ダイナマイトは減らない。',
  },
  minesDensity: {
    name: '地雷の数を選ぶ',
    effect: () => '少なめか、砂の増える多めか',
    tip: '少なければ早く終わり、多ければもうかります。運まかせになることはありません。',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の盤面を始める',
    tip: 'コパイロットが盤面から盤面へ進み、連鎖が満タンになれば確定もします。',
  },
  mergeDesk: { name: '2048を開く', effect: () => '新しいゲーム。シリコンがもらえる' },
  mergeYield: { name: '炉の温度を上げる', effect: multiplies('シリコン') },
  mergeCrew: { name: crewName, effect: crew },
  mergePace: { name: paceName, effect: pace },
  mergeLogic: {
    name: '戦略を教える',
    effect: levels(
      'エージェントがタイルを隅に寄せる',
      'エージェントがどの手も先に試す',
      'エージェントが次のタイルに備える',
      'エージェントが混んできたらもっと先を読む',
    ),
    tip: smarter,
  },
  mergeGrid: {
    name: '5 × 5の盤面',
    effect: () => 'ずっと大きなタイルが作れる。エージェントも同じ',
    tip: '次の盤面から25マスになります。エージェントも新しい盤面から切り替わります。',
  },
  mergeUndo: {
    name: '元に戻す',
    effect: levels('1手戻せる', '盤面ごとに3手戻せる', '盤面ごとに9手戻せる'),
    tip: (at) =>
      `${at}のボタンで一手戻せる。もらったシリコンは、この盤面で次に稼いだ分から差し引かれるよ。`,
  },
  mergeCombo: {
    name: 'コンボ',
    effect: () => '毎手くっつけると最大 ×3',
    tip: 'くっつく手が続くとコンボが上がり、くっつかない手で半分になります。',
  },
  mergeHammer: {
    name: 'ハンマー',
    effect: (_, next) => `盤面ごとにタイルを${next}個たたき割る`,
    tip: 'ハンマーを選んでからタイルを選ぼう。割ると手を戻せる履歴が消える。最後の1枚は割れないよ。',
  },
  mergeSeeds: {
    name: '大きなタイル',
    effect: (now, next) =>
      `${2 ** (now + 1)}の代わりに${2 ** (next + 1)}から始まる。エージェントも同じ`,
    tip: 'いまのタイルがすべて2倍になりました。これから出るタイルも大きくなります。',
  },
  mergeRescue: {
    name: 'ガベージコレクション',
    effect: (_, next) => `詰まっても${next}回まで続けられる`,
    tip: '手詰まりになると、小さいタイルがいくつか消える。手を戻せる履歴も一緒に消えるよ。',
  },
  mergeHelper: {
    name: 'コパイロット',
    effect: (_, next) => `手を止めると代わりに動かす。${every(next)}`,
    tip: '2秒止まると交代します。あなたが動かせば、また戻ります。',
  },
  mergeWild: {
    name: 'ワイルドカード',
    effect: () => 'たいていの数と仲よくくっつく星が、ときどき出る',
    tip: '星は、上限までの数なら誰とでもくっつきますが、星どうしはくっつきません。スターはプライドが高いのです。',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の盤面を買う',
    tip: '砂があるかぎり、コパイロットが盤面から盤面へ進みます。',
  },
  towerDesk: { name: 'ハノイを開く', effect: () => '新しいゲーム。チップがもらえる' },
  towerCrew: { name: crewName, effect: crew },
  towerPace: { name: paceName, effect: pace },
  towerDisks: {
    name: '高い塔',
    effect: (now, next) => `円盤 ${now} → ${next}枚。エージェントも同じ`,
  },
  towerPeg: {
    name: '4本目の杭',
    effect: () => '高い塔の手数がぐっと減る。エージェントも同じ',
    tip: '次の塔から杭が1本増えます。円盤10枚なら1,023手が49手に。',
  },
  towerUndo: {
    name: '元に戻す',
    effect: () => '直近の100手まで戻せる',
    tip: '完成前なら直近の100手まで戻せる。戻した分は手数に入らず、小さい円盤に載せるために使った回数も戻るよ。',
  },
  towerGuide: {
    name: 'ガイド',
    effect: () => '最善の次の手を矢印で示す',
    tip: '上向きの矢印で持ち上げ、下向きの矢印で置きます。',
  },
  towerFlawless: {
    name: '完璧主義',
    effect: () => '最短手数で続けると最大 ×3',
    tip: '目標手数以内なら次の塔のボーナスが最大 ×3 まで上がる。目標を超えて完成するとリセット。',
  },
  towerGrip: {
    name: 'バッチ処理',
    effect: (_, next) => `円盤を${next}枚まとめて動かす。エージェントも同じ`,
    tip: '次の塔から、円盤がまとまって動きます。エージェントも同じです。',
  },
  towerHelper: {
    name: 'コパイロット',
    effect: (_, next) => `手を止めると代わりに動かす。${every(next)}`,
    tip: '2秒止まると交代し、いつも最善の手を打ちます。',
  },
  towerLoose: {
    name: 'フォースプッシュ',
    effect: (_, next) => `小さい円盤の上に置ける。${next}回`,
    tip: '小さい円盤に載せると自動で1回消費。目標手数を下回ればチップが増えるよ。',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の塔を用意する',
    tip: 'コパイロットが塔から塔へ進みます。',
  },
  snakeDesk: { name: 'スネークを開く', effect: () => '新しいゲーム。電力がもらえる' },
  snakeYield: { name: '急速充電', effect: multiplies('電力') },
  snakeCrew: { name: crewName, effect: crew },
  snakePace: { name: paceName, effect: pace },
  snakeLogic: {
    name: '先読みを教える',
    effect: levels(
      'エージェントが狭い所を避ける',
      'エージェントが必ず逃げ道を残す',
      'エージェントがコートを埋めつくす',
    ),
    tip: smarter,
  },
  snakeCourt: {
    name: '広いコート',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next}マス。エージェントも同じ`,
    tip: '次のプレイから広くなり、ひと口ごとの報酬も増えます。',
  },
  snakeSpeed: {
    name: 'スピードアップ',
    effect: levels('「速い」が選べる。報酬 ×1.4', '「猛烈」が選べる。報酬 ×2'),
    tip: (at) => `速さは${at}で、いつでも選べます。`,
  },
  snakeFood: {
    name: 'おかわり',
    effect: (_, next) => `自分のコートにえさが同時に${next + 1}個`,
    tip: 'えさが増えたので、次のひと口はいつもすぐそこです。',
  },
  snakeGold: {
    name: '金のえさ',
    effect: () => 'ときどき、報酬 ×5の星が出る',
    tip: '星はひと口で5口ぶんです。ただし、長くは待ってくれません。',
  },
  snakeBrake: {
    name: 'ブレークポイント',
    effect: (_, next) => `ぶつかる直前に止まる。1プレイ${next}回`,
    tip: 'ぎりぎりのところで止まります。落ち着いて逃げ道を選びましょう。',
  },
  snakeSkin: {
    name: 'クラッシュ復旧',
    effect: (_, next) => `ぶつかっても続行。1プレイに${next}回`,
    tip: '尻尾はだいたい半分に。まだ動けないときはさらに短くなります。ひと口の報酬はそのままです。',
  },
  snakeHelper: {
    name: 'コパイロット',
    effect: (_, next) => `止めているあいだ代わりに動かす。${every(next)}`,
    tip: '2秒止まると交代します。あなたが曲がれば、また戻ります。',
  },
  snakeOpen: {
    name: 'オーバーフロー',
    effect: () => '端から出ると反対側から入る',
    tip: '壁がなくなりました。止められるのは自分の尻尾だけです。',
  },
  snakeReach: {
    name: 'プリフェッチ',
    effect: (_, next) => `${next}マス先のえさに届く`,
    tip: 'まっすぐ先にあるえさは、着く前にあなたのものです。',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次のプレイを始める',
    tip: 'コパイロットが休まずプレイを続けます。',
  },
  plug: {
    name: 'コンセント',
    effect: (_, next) =>
      next === 1 ? 'エージェントや盤面を電力で動かす' : `同時に${next}か所まで給電`,
    tip: 'ほかのゲームのエージェントと盤面に、スイッチがつきました。試してみましょう。',
  },
  voltage: {
    name: '電圧',
    effect: (now, next) =>
      now ? `給電中 ×${times(now)} → ×${times(next)}` : '給電したものがもっと働く',
    tip: '電力の消費はそのままで、給電したものがもっと働きます。',
  },
  surge: {
    name: 'ターボ',
    effect: (_, next) => `しばらくのあいだ、ゲームひとつの報酬 ×${times(next)}`,
    tip: 'ほかのゲームで時間を選びます。そのゲームの盤面とエージェントの報酬が増えます。',
  },
  nights: {
    name: '稼働時間',
    effect: (now, next) =>
      now === next
        ? 'すでに留守中の時間制限はありません'
        : `留守中もエージェントが働く: ${now} → ${next}時間`,
  },
  overtime: { name: 'コア増設', effect: multiplies('全エージェントの速さ') },
  calendar: { name: 'ムーアの法則', effect: multiplies('すべての報酬') },
  queue: {
    name: 'キュー',
    effect: (now, next) => (now === 0 ? '足りしだい自動で買う' : `${now} → ${next}件`),
    tip: 'まだ買えないものをタップしておくと、買えるようになりしだい買います。留守中もです。アップグレードは次のレベルのためにキューに残ります。',
  },
  habits: {
    name: 'dotfiles',
    effect: () => '前に持っていた道具がひとりでに戻る',
    tip: 'これからはどのバージョンでも、足りしだい道具が戻ります。これはずっと残ります。',
  },
  sudokuDesk: { name: 'ナンプレ', effect: () => 'トークンがもらえる' },
  sudokuYield: { name: '良いトークナイザー', effect: multiplies('トークン') },
  sudokuCrew: { name: crewName, effect: crew },
  sudokuPace: { name: paceName, effect: pace },
  sudokuMarks: {
    name: '候補メモ',
    effect: () => 'どのマスにも、入りうる数字が見える',
    tip: '小さな数字は候補。「消す」で数字を選ぶと候補から消える。もう一度選べば元どおり。',
  },
  sudokuLast: {
    name: '自動補完',
    effect: () => '行・列・ブロックの最後の1マスが埋まる',
    tip: '行・列・ブロックの空きがひとつになると、ひとりでに埋まります。',
  },
  sudokuGrids: {
    name: '大きな問題',
    effect: levels('6 × 6。エージェントも使える', '9 × 9。エージェントも使える'),
    tip: (at) => `サイズは${at}で選べます。大きいほど報酬もずっと増えます。`,
  },
  sudokuEraser: {
    name: '消しゴム',
    effect: (_, next) => `問題ごとに間違いを${next}回多く許す`,
    tip: 'ふつうは3回目の間違いで終わりです。消しゴムで消した分は数えず、報酬も減りません。',
  },
  sudokuHouse: {
    name: 'フルハウス',
    effect: () => '行・列・ブロックがそろうたびに報酬',
    tip: '1マスでいくつも同時にそろえると、ひとつずつよりずっともうかります。',
  },
  sudokuGrades: {
    name: '難しい問題',
    effect: levels('中級は報酬が増える', '上級はもっと増える', '鬼級はいちばん増える'),
    tip: (at) => `9 × 9の難しさは${at}で選べます。運まかせになることはありません。`,
  },
  sudokuHelper: {
    name: 'コパイロット',
    effect: (_, next) => `代わりに数字を書く。${every(next)}`,
    tip: 'このページを開いているあいだ、研究済みの解き方であなたの問題を進めます。',
  },
  sudokuDominoes: {
    name: 'Tab, Tab, Tab',
    effect: () => '候補がひとつだけのマスが埋まる',
    tip: 'よい数字をひとつ書けば、続けてずらりと埋まるかもしれません。',
  },
  sudokuStamp: {
    name: 'すべて置換',
    effect: (_, next) => `同じ数字を全部書く。問題ごとに${next}回`,
    tip: '「全部」を選んでから数字を選びます。その数字のマスが一度に埋まります。',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の問題を始める',
    tip: 'コパイロットが問題から問題へ進みます。',
  },
  studyLines: {
    name: 'アテンション',
    effect: () => '論理エージェントの報酬 ×2、ナンプレも上達',
  },
  studyPairs: {
    name: 'リフレクション',
    effect: () => '論理エージェントの報酬 ×2、ナンプレも上達',
  },
  studyWings: { name: '木探索', effect: () => '論理エージェントの報酬 ×2、ナンプレも上達' },
  studyPractice: { name: 'メカニカルキーボード', effect: multiplies('自分で解く盤面') },
  studyTempo: { name: '低レイテンシ', effect: multiplies('コパイロットの速さ') },
  studyOffices: {
    name: 'サブエージェント',
    effect: (now, next) => `どのゲームにもエージェントをあと${next - now}体`,
  },
  studyShifts: { name: '並列化', effect: multiplies('全エージェントの速さ') },
  studyReviews: { name: '蒸留', effect: multiplies('パラメータごとの効果') },
  pipesDesk: { name: 'パイプ', effect: () => '帯域がもらえる' },
  pipesYield: { name: '太いパイプ', effect: multiplies('帯域') },
  pipesCrew: { name: crewName, effect: crew },
  pipesPace: { name: paceName, effect: pace },
  pipesLogic: {
    name: '配線を教える',
    effect: levels(
      'エージェントが端から攻める',
      'エージェントが向きの決まるものだけ回す',
      'エージェントが盤面全体を一度に見る',
    ),
    tip: 'エージェントのむだな回転が減りました。',
  },
  pipesTurn: {
    name: '全二重',
    effect: () => 'タイルを左にも回せる',
    tip: '右クリックか長押しで選んだ向きとは逆に回る。ショートカットはいつでも左回り。',
  },
  pipesSnug: {
    name: 'プラグ・アンド・プレイ',
    effect: () => '水の隣で向きがひとつに決まるタイルは自動で回る',
    tip: 'タイルまで水を引きましょう。向きがひとつしかなければ、ひとりでに回り、その次も続くかもしれません。自分で最後に回したタイルには口を出しません。',
  },
  pipesWorks: {
    name: '大きなネットワーク',
    effect: levels(
      '7 × 9。エージェントも使える',
      '9 × 11。エージェントも使える',
      '11 × 15。エージェントも使える',
    ),
    tip: (at) => `サイズは${at}で選べます。大きいほど報酬もずっと増えます。`,
  },
  pipesThrift: {
    name: 'コードゴルフ',
    effect: () => '必要より少ない回転なら最大 ×2',
    tip: '道具が回したぶんは数えません。できるだけ節約しましょう。',
  },
  pipesPressure: {
    name: 'バースト',
    effect: () => '水が一気に流れるとその場で報酬',
    tip: '1枚の先をすべて整えておいて、その1枚を最後に回しましょう。',
  },
  pipesPatch: {
    name: 'パッチ',
    effect: (_, next) => `タイル${next}枚までは乾いたままでよい`,
    tip: 'パッチ1枚につき、水が届かないマスが1つあってもクリア。残りの数には反映済み。',
  },
  pipesRubber: {
    name: 'アダプター',
    effect: (_, next) => `どこにでもつながる。盤面ごとに${next}回`,
    tip: '「アダプター」を選んでからタイルを選びます。四方から水を受けます。',
  },
  pipesHelper: {
    name: 'コパイロット',
    effect: (_, next) => `代わりにタイルを回す。${every(next)}`,
    tip: 'このページを開いているあいだ働きます。向きが決まらないタイルの前では、少し考えるふりをすることも。',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の盤面を始める',
    tip: 'コパイロットが盤面から盤面へ進みます。',
  },
  main: {
    name: 'パイプライン',
    effect: (now, next) =>
      now === 0 ? '3つのゲームをつなぎ、エージェントどうしが助け合う' : `ゲーム ${now} → ${next}個`,
    tip: '上流のエージェントが多いほど、下流のゲームの報酬が増えます。いちばん欲しいものを最後に。',
  },
  nonogramDesk: { name: 'ノノグラム', effect: () => 'ピクセルがもらえる' },
  nonogramYield: { name: '高解像度', effect: multiplies('ピクセル') },
  nonogramCrew: { name: crewName, effect: crew },
  nonogramPace: { name: paceName, effect: pace },
  nonogramLogic: {
    name: '絵を教える',
    effect: levels(
      'エージェントが変化のあった所を見る',
      'エージェントが手がかりの多い所から始める',
      'エージェントがひと塗りで2マス塗る',
    ),
    tip: smarter,
  },
  nonogramCrosses: {
    name: 'バツ印',
    effect: () => 'そろった行と列の残りにバツがつく',
    tip: '行や列を塗り終えると、残りのマスにバツがつきます。',
  },
  nonogramSizes: {
    name: '大きな絵',
    effect: levels(
      '8 × 8。エージェントも使える。新しい組も飾れる',
      '10 × 10。エージェントも使える。新しい組も飾れる',
      '15 × 15。エージェントも使える。新しい組も飾れる',
    ),
    tip: (at) => `サイズは${at}で選べます。大きいほど報酬もずっと増えます。`,
  },
  nonogramEraser: {
    name: '消しゴム',
    effect: (_, next) => `絵ごとに間違いを${next}回多く許す`,
    tip: 'ふつうは3回目の間違いで終わりです。消しゴムで消した分は数えず、報酬も減りません。',
  },
  nonogramLines: {
    name: '走査線',
    effect: () => '行や列がそろうたびに報酬',
    tip: '1マスでいくつも同時にそろえると、ひとつずつよりずっともうかります。',
  },
  nonogramRunning: {
    name: '塗りつぶし',
    effect: () => '分かるところまで絵の具が流れる',
    tip: '1マス塗ると、その行と列で確実なところも塗られます。',
  },
  nonogramStart: {
    name: 'シード',
    effect: (_, next) => `${next}本の行か列が最初から塗ってある`,
    tip: 'どの絵も、いくつかの行や列が済んだところから始まります。',
  },
  nonogramRoller: {
    name: 'ローラー',
    effect: (_, next) => `1列まるごと塗る。絵ごとに${next}回`,
    tip: 'ローラーを選んで数字を押すと、その行や列を塗りきる。マスを押すと横一列だよ。',
  },
  nonogramHelper: {
    name: 'コパイロット',
    effect: (_, next) => `代わりにマスを塗る。${every(next)}`,
    tip: 'このページを開いているあいだ、手がかりから分かるところを塗ってくれます。',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の絵を始める',
    tip: 'コパイロットが絵から絵へ進みます。',
  },
  arrowsDesk: { name: '矢印', effect: () => '信号がもらえる' },
  arrowsYield: { name: '信号増幅', effect: multiplies('信号') },
  arrowsCrew: { name: crewName, effect: crew },
  arrowsPace: { name: paceName, effect: pace },
  arrowsLogic: {
    name: '見通しを教える',
    effect: levels(
      'エージェントが道のあきを確かめる',
      'エージェントが始まった連鎖をたどる',
      'エージェントが長い連鎖のために道をあける',
    ),
    tip: smarter,
  },
  arrowsTrace: {
    name: 'スタックトレース',
    effect: () => '飛ばせる矢印が分かる',
    tip: '色のついた矢印は道があいています。',
  },
  arrowsSizes: {
    name: '広い盤面',
    effect: levels(
      '7 × 8。エージェントも使える',
      '9 × 11。エージェントも使える',
      '12 × 15。エージェントも使える',
    ),
    tip: (at) => `サイズは${at}で選べます。大きいほど報酬もずっと増えます。`,
  },
  arrowsFlush: {
    name: 'フラッシュ',
    effect: () => 'じゃまし合う矢印がなくなれば一斉に飛ぶ',
    tip: '最後のもつれをほどけば、残りはひとりでに飛んでいきます。',
  },
  arrowsGrace: {
    name: 'ソフトフェイル',
    effect: (_, next) => `ふさがれた矢印を盤面ごとに${next}回押しても連鎖が切れない`,
    tip: '連鎖中にぶつかっても、残り回数を1つ使って連鎖を守るよ。',
  },
  arrowsChain: {
    name: '末尾呼び出し',
    effect: (now, next) => `連鎖ひとつごとに +${100 + 50 * now}% → +${100 + 50 * next}%`,
    tip: '長い連鎖の報酬がぐんと増えました。始める前に先を読みましょう。',
  },
  arrowsBuffer: {
    name: 'バッファ',
    effect: (_, next) => `${next}手前に自由になった矢印でも連鎖が続く`,
    tip: '連鎖が続いていれば、少し前に道が開いた矢印も連鎖に加えられる。',
  },
  arrowsForce: {
    name: 'オーバーライド',
    effect: (_, next) => `ふさがれた矢印を飛ばす。盤面ごとに${next}回`,
    tip: '道がふさがった矢印を強引に飛ばすと連鎖が続く。道が空いていれば回数は減らず、連鎖も通常どおり。',
  },
  arrowsHelper: {
    name: 'コパイロット',
    effect: (_, next) => `代わりに矢印を飛ばす。${every(next)}`,
    tip: 'このページを開いているあいだ、あなたの盤面で連鎖をたどります。',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => 'コパイロットが次の盤面を始める',
    tip: 'コパイロットが盤面から盤面へ進みます。',
  },
  hooks: {
    name: 'フック',
    effect: (now, next) =>
      now === 0 ? '自分だけのルール: これが起きたら、あれをする' : `フック ${now} → ${next}個`,
    tip: 'このページで書けます。どのゲームでも、留守中でも働きます。',
  },
  hookEffects: {
    name: 'ツール使用',
    effect: levels(
      'フックでエージェントを残業させる',
      'フックでターボを始める',
      'フックで買い物をする',
      'フックでコンテキストを新しくする',
      'フックで新バージョンを学習する',
    ),
    tip: 'フックにできることが増えました。ほかのフックを起こすと、起こされたほうは強くなります。',
  },
  hookEvents: {
    name: 'イベントリスナー',
    effect: levels(
      'フックがエージェントの勝ちに気づく',
      'フックが5連勝に気づく',
      'フックがターボに気づく',
      'フックが買い物に気づく',
      'フックがあなたの帰りに気づく',
      'フックが新バージョンに気づく',
    ),
    tip: 'フックが待てることが増えました。めったに起きないものほど強力です。',
  },
  hookGain: { name: 'アンプ', effect: multiplies('全フック') },
  hookRelay: {
    name: '中継器',
    effect: (now, next) =>
      `前にあるフックひとつごとに +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  mainStrength: {
    name: 'スループット',
    effect: (now, next) =>
      `上流のエージェント1体ごとに +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  passwordDesk: { name: 'パスワード', effect: () => '並んだゲームの資源がもらえる' },
  passwordNotes: {
    name: 'メモ',
    effect: () => 'ありえないものを消し、残りを数える',
    tip: '枠を選ぶと、そこに入るはずのないゲームに線が引かれます。それでも入れたいなら、止めません。',
  },
  passwordFill: {
    name: '自動入力',
    effect: () => 'まだありえる並びを入れる',
    tip: (at) =>
      `${at}のボタンで空き枠を埋めます。手がかりと矛盾しない限り、選んだゲームはそのまま。矛盾する場合や全枠が埋まっている場合は、組み合わせを選び直します。`,
  },
  passwordSizes: {
    name: '強いパスワード',
    effect: levels(
      '3枠。6つのゲームから選ぶ',
      '4枠。6つのゲームから選ぶ',
      '4枠。8つのゲームから選ぶ',
      '5枠。8つのゲームから選ぶ',
    ),
    tip: '難しくなるほど、中身も豪華に。ゲームを置いたり答えを試したりした後なら、次の鍵からです。',
  },
  passwordSticky: {
    name: '付箋',
    effect: () => 'どのパスワードも、ゲームが1つ書いてある',
    tip: '案の定、キーボードの裏に。付箋のゲームはその位置で正解です。もう入力を始めていたら、付箋は次の鍵から。',
  },
  passwordHelper: {
    name: '解読係',
    effect: () => 'ひとりで錠を開ける',
    tip: 'どのページにいても働いてくれます。手を出される前に自分で開ければ、中身は4倍です。',
  },
  reversiDesk: { name: 'リバーシ', effect: () => '前のバージョンが稼いだ資源がもらえる' },
  reversiHint: {
    name: '参考意見',
    effect: () => 'このバージョンならどこに置くかを示す',
    tip: '点線の輪がおすすめの場所です。いつも自信満々で、ときどき正しいです。',
  },
  reversiUndo: {
    name: '待った',
    effect: levels('盤面ごとに1手戻せる', '盤面ごとに3手戻せる'),
    tip: (at) =>
      `${at}のボタンで、最後の一手と相手の返事をなかったことにできます。相手も見なかったふりをしてくれます。`,
  },
  reversiBoard: {
    name: '大きな盤',
    effect: () => '8 × 8。取れる石が増える',
    tip: 'これからの盤は8 × 8です。打ちかけの盤だけはそのままです。勝つ余地も、悔やむ余地も広がります。',
  },
  reversiCorner: {
    name: 'ハンデ',
    effect: () => '角が1つ、最初から自分のもの',
    tip: '角の石は誰にも裏返せません。前のバージョンはずるいと言いますが、これは経験の差です。',
  },
  reversiHelper: {
    name: '自動対局',
    effect: () => 'このバージョンがひとりで打つ',
    tip: 'ほかのゲームを遊んでいても対局は続きます。自分で打つか、一手戻すと、1分間待ってくれます。ページを閉じている間も、この1分に含まれます。',
  },
  lifeDesk: { name: 'ライフゲーム', effect: () => '生き残りがエージェントを手伝う' },
  lifeSight: {
    name: 'プレビュー',
    effect: levels('1ステップ先の細胞が見える', '4ステップ先の細胞が見える'),
    tip: 'そのとき生きている細胞に点がつきます。その先は、また運まかせです。',
  },
  lifeMemory: {
    name: '種の保管庫',
    effect: () => '勤務中の組を最初の配置で呼び戻す',
    tip: (at) =>
      `${at}のボタンで、勤務中の組が最初の配置に戻ります。細胞を1つ動かせば、手柄はぜんぶあなたのものです。`,
  },
  lifePace: {
    name: '早送り',
    effect: levels('自分で育てる分が3倍速になる', '自分で育てる分が10倍速になる'),
    tip: '速くなるのは自分で育てる分だけです。庭師には時間がいくらでもあります。',
  },
  lifeHelper: {
    name: '庭師',
    effect: () => 'ひとりで細胞を試し続ける',
    tip: '勤務中の組をもとに、細胞を1つか2つ動かすか足すかして、あとは祈ります。どのページにいても祈っています。',
  },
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
    upgrades,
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
