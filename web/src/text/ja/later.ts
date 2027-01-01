import type { Perk, SetView, Talent } from '../../engine/protocol'
import type { Effect } from '../en'
import type { Later } from '../en/later'
import { count, duration, price, times } from '../format'
import { multiplies } from '.'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `${what} ×${times(now)}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: '連勝', about: '連勝ポイント1点につき、あなたの報酬が5%増える。最大 ×2。' },
  rested: {
    name: '新鮮なコンテキスト',
    about: '最後の一手から1分後、8秒休むごとに自分の報酬が4倍になる時間が1秒貯まる。最大1時間。',
  },
  nerve: {
    name: 'try / catch',
    about: '地雷で失う収穫は半分だけ。1勝が連勝ふたつぶんになる。',
  },
  secondNature: {
    name: 'リトライ',
    about: '信管、ハンマー、ブレークポイントなどが、盤面ごとにもう1回使える。',
  },
  virtuoso: { name: 'フロー状態', about: '連勝の効果が最大 ×3まで伸びる。' },
  momentum: {
    name: 'ウォームキャッシュ',
    about: '任せておくと、エージェントが4時間で ×9まで速くなる。',
  },
  nightShift: { name: 'デーモン', about: '留守中、エージェントが2倍長く働く。' },
  veterans: {
    name: 'スターターキット',
    about:
      '最初の4ゲームが開いた状態でスタート。解放済みの各メインゲームにエージェントが最低2体つく。',
  },
  foreman: {
    name: '自動承認',
    about: '道具は買わず、アップグレードだけを自動購入。1段階に使うのは各資源の手持ちの10%まで。',
  },
  longHaul: { name: '夜間ジョブ', about: 'キャッシュが1日かけて ×13まで温まり続ける。' },
  apprentices: {
    name: 'フューショット',
    about: '勝つたびにそのゲームのエージェントの報酬が2.5倍になる時間が1時間延びる。最大8時間。',
  },
  sharedNotes: {
    name: '共有コンテキスト',
    about: 'あなたが勝つと、そのゲームのエージェント1分ぶんの報酬もつく。',
  },
  rounds: {
    name: 'コンテキストスイッチ',
    about: '勝つと、次に勝つまでほかのゲームでの自分の報酬が2倍になる。',
  },
  openLessons: {
    name: '転移学習',
    about: 'あなたが勝つと、全ゲームのエージェントが学習する。',
  },
  duet: { name: '手放し運転', about: 'コパイロットだけで解いても、満額もらえる。' },
  growth: {
    name: '自動更新',
    about: '新しい盤面がいちばん良いサイズになる。別のを選べば、それが続く。',
  },
  bulk: {
    name: 'すべて承認',
    about: '買えるものをワンタッチでまとめ買い。道具を優先し、予約した道具の分は残す。',
  },
  routine: {
    name: '設定の同期',
    about: 'サイズ、給電、キューが、新しいバージョンでも戻る。',
  },
  finish: {
    name: 'オートコンプリート',
    about: 'プレイ中、残り20%から手伝う。対象は2048とスネーク以外のメインゲーム。',
  },
  reflex: {
    name: 'ジャストインタイム',
    about: '短いターボに必要な電力が手持ちの10%以内なら、プレイ中のゲームで自動発動。',
  },
  opening: {
    name: 'ボイラープレート',
    about: '自分で打ち始めると最初の20%を手伝う。対象は2048とスネーク以外のメインゲーム。',
  },
  balance: {
    name: 'ロードバランサー',
    about: 'プレイ中は自分の盤面に優先して給電。残りのコンセントは稼ぎの多いチームから順に使う。',
  },
  printer: {
    name: 'ナイトリービルド',
    about:
      '留守中か、放置して10分たつと、パラメータが2倍以上になるたびに新しいバージョンを自動で開始。世代交代の目標で止まる。',
  },
  curator: {
    name: '写真記憶',
    about: 'ピクセルを半分まで使って、記憶がひとりでに戻る。',
  },
  buyer: { name: 'バックログ', about: '安い道具から順に自動購入。予約した道具の分は残す。' },
  headStart: {
    name: 'レビュー待ち',
    about:
      '10分以上留守にすると、メインゲームの各盤面を60%まで進めようとする。2048とスネークは対象外。',
  },
  diploma: {
    name: 'ファインチューニング',
    about: '1勝ごとにエージェントの報酬が2.5倍になる時間が2時間延びる。最大16時間。',
  },
}

const words: Later = {
  merge: {
    lastTile: '最後の1枚は残そう。すべらせるものがなくなっちゃう。',
    owed: (value) => ({
      label: `精算待ちのシリコン ${price(value)}`,
      about: '手を戻してもシリコンは手元に残るよ。この盤面で次に稼いだ分から順に差し引かれる。',
    }),
    highest: (tile) => `最大のタイル: ${tile}`,
    stuck: 'もうすべらせません。',
    newBoard: (ore) => `新しい盤面（砂 ${price(ore)}）`,
    undo: (left) => `戻す（${left}）`,
    hammer: (left) => `ハンマー（${left}）`,
    smash: 'たたき割るタイルを選んでください。',
    tile: (value) => `${value}をたたき割る`,
    wild: '星',
    slide: { left: '左へ', up: '上へ', down: '下へ', right: '右へ' },
    board: '2048の盤面',
    row: (row, cells) => `${row}行: ${cells.join('、')}`,
    empty: '空き',
  },
  tower: {
    playing: (moves, fewest) => `${count(moves)}手 · 目標 ${count(fewest)}手`,
    done: (moves, fewest) =>
      moves < fewest
        ? `${moves}手で完成。最短より少ない！`
        : moves === fewest
          ? `完璧！ ${moves}手で完成`
          : `${moves}手で完成。最短は${fewest}手。`,
    stamp: '完成',
    newTower: '新しい塔',
    disks: (height) => `円盤${height}枚`,
    fewer: '円盤を減らす',
    more: '円盤を増やす',
    undo: '戻す',
    loose: (left) => `フォースプッシュ ${left}回`,
    board: 'ハノイの塔',
    peg: (number, disks, lifted, goal) =>
      `杭${number}${goal ? '、ゴール' : ''}、${disks.length === 0 ? '空き' : `下から円盤 ${disks.join('、')}`}${lifted ? '、いちばん上を持ち上げ中' : ''}`,
    hint: { from: '、次はここを持ち上げる', to: '、次はここに置く' },
  },
  snake: {
    fresh: '向きを選ぶと動きだします。',
    bites: (bites) => `${count(bites)}口`,
    paused: '一時停止中。空いている方向を選ぶと再開。',
    braked: '危ない！ 逃げ道を選びましょう。',
    shed: '尻尾はまた伸びます。方向を選んで、いただきます！',
    crashed: (bites) => `いたた！ ${bites}口でした。`,
    full: 'コートを埋めつくしました！',
    stamp: '満腹',
    speed: '速さと、ひと口の報酬',
    speeds: { own: 'マイペース', slow: '遅い', normal: 'ふつう', fast: '速い', frantic: '猛烈' },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: '新しいプレイ',
    pause: '一時停止',
    turn: { left: '左へ', up: '上へ', down: '下へ', right: '右へ' },
    headings: { left: '左', up: '上', down: '下', right: '右' },
    court: (side) => `スネークのコート、${side} × ${side}`,
    place: (row, column) => `${row}行${column}列`,
    situation: (head, heading, food) => `頭は${head}、${heading}向き。えさは${food.join('と')}。`,
  },
  sudoku: {
    playing: (empty) => `残り${empty}マス`,
    slips: (slips, most) => `間違い ${slips} / ${most}`,
    won: 'クリア！',
    lost: '間違いが多すぎました。書いたぶんの報酬は少し出ます。',
    stamp: '正解',
    newGrid: '新しい問題',
    size: '問題のサイズ',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: '難しさ',
    grades: ['初級', '中級', '上級', '鬼級'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: '数字',
    mode: '鉛筆',
    modes: { write: '書く', cross: '消す', stamp: (left) => `全部（${left}）` },
    digit: (digit, left) => (left === 0 ? `${digit}、済み` : `${digit}、残り${left}`),
    board: (side) => `ナンプレの問題、${side} × ${side}`,
    cell: (row, column, contents) => `${row}行${column}列、${contents}`,
    contents: {
      given: (digit) => `${digit}、問題の数字`,
      written: (digit) => `${digit}`,
      empty: '空き',
      marks: (digits) => `空き、候補は ${digits.join('、')}`,
      wrong: (digits) => `${digits.join('、')}ではない`,
    },
  },
  pipes: {
    playing: (dry, turns, fewest) => `あと${dry}枚 · ${count(turns)}回転 · 目標 ${count(fewest)}回`,
    done: (turns, fewest) =>
      turns < fewest
        ? `${fewest}回のところを${turns}回で完成！`
        : turns === fewest
          ? `完璧！ ${turns}回で完成`
          : `${turns}回で完成。最少は${fewest}回。`,
    stamp: '開通',
    newBoard: '新しい盤面',
    size: '盤面のサイズ',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: '道具',
    tools: { right: '右回り', left: '左回り', rubber: (left) => `アダプター（${left}）` },
    board: (width, height) => `パイプ、${width} × ${height}`,
    sides: ['上', '右', '下', '左'],
    leads: (sides) => `${sides.join('・')}につながる`,
    rubber: 'アダプター',
    dry: '乾いている',
    wet: '水が来ている',
    cell: (row, column, pipe, state) => `${row}行${column}列、${pipe}、${state}`,
  },
  nonogram: {
    unmark: 'もう一度バツをつけると自分の印が消えるよ。',
    playing: (left) => `あと${left}マス`,
    unsure: '手がかりが欠けています',
    slips: (slips, most) => `間違い ${slips} / ${most}`,
    won: '描けた！',
    lost: '間違いが多すぎました。塗ったぶんの報酬は少し出ます。',
    stamp: '現像済',
    hung: '思い出した',
    newBoard: '新しい絵',
    newPicture: '記憶を描く',
    size: '絵のサイズ',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: '道具',
    tools: { fill: '塗る', cross: 'バツ', roller: (left) => `ローラー（${left}）` },
    board: (side) => `ノノグラム、${side} × ${side}`,
    row: '行',
    column: '列',
    clue: (name, line, blocks) =>
      `${line}${name}: ${blocks === null ? '不明' : blocks.join('、') || 'なし'}`,
    roll: (line) => `${line}をまるごと塗る`,
    cell: (row, column, contents) => `${row}行${column}列、${contents}`,
    contents: {
      ink: '塗った',
      empty: 'バツ',
      guess: '自分でつけたバツ',
      slip: '間違えて塗った',
      blank: '空き',
    },
  },
  arrows: {
    playing: (left, chain) => `あと${left}本${chain > 1 ? ` · ${chain}連鎖` : ''}`,
    bumped: '何かがふさいでいます。',
    done: (longest) => `全部飛びました！ 最長${longest}連鎖`,
    stamp: '全消し',
    newBoard: '新しい盤面',
    size: '盤面のサイズ',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: '道具',
    tools: { launch: '飛ばす', force: (left) => `強制（${left}）` },
    board: (width, height) => `矢印、${width} × ${height}`,
    headings: { up: '上', right: '右', down: '下', left: '左' },
    arrow: (heading, row, column, notes) =>
      `${heading}向き、${row}行${column}列${notes.map((note) => `、${note}`).join('')}`,
    free: '道があいている',
    link: '連鎖が続く',
    tied: 'ほかの矢印とひと組',
  },
  password: {
    pick: (empty, slots) =>
      empty === slots
        ? `ちがうゲームを${slots}つ、1枠に1つずつ選びましょう`
        : `あと${empty}つ選びましょう`,
    ready: 'これかもしれません。試してみましょう！',
    waiting: (left) =>
      left === 0 ? '全勝です。さて、錠の返事は？' : `あと${left}勝。盤面を開けば手伝えます`,
    answer: (right, near) =>
      right + near === 0
        ? 'どれも入っていません。それも手がかりです。'
        : `枠まで正解が${right}つ、枠ちがいが${near}つ`,
    takes: (slots) => `ちがうゲームが${slots}個いります。`,
    tried: 'それはもう試しました。',
    opened: (guesses) =>
      guesses === 1 ? '1回で開きました。実力です！' : `${guesses}回で開きました！`,
    stamp: '解錠',
    try: '試す',
    next: '次の錠',
    slots: '今回の予想',
    slot: (number, game) => `枠${number}：${game}`,
    sticky: (number, game) => `枠${number}：${game}、と付箋にある`,
    out: (game, slot) => `${game}、枠${slot}ではない`,
    empty: '空',
    help: (game) => `${game}、まだ勝ちなし。盤面を開く`,
    won: (game) => `${game}、勝利`,
    shelf: 'ゲーム',
    past: 'これまでの予想',
    guess: (games, right, near) => `${games.join('、')}：枠まで正解${right}、枠ちがい${near}`,
    legend: { right: '枠まで正解', near: '枠ちがい' },
    fill: '自動入力',
    left: (codes) => ({
      label: `残り${count(codes)}通り`,
      about: '錠のこれまでの返事と食いちがわない並びの数です。そのうちの1つが正解です。',
    }),
    inside: (moves) => ({
      label: `錠の中：${count(moves)}手`,
      about: '次の一回で開けば、並んだゲームのどのエージェントも、これだけの手を一気に進めます。',
    }),
    breaker: '解読係',
    skills: {
      careless: '覚えているのは直前の2回だけ。ナンプレの研究が効きます。',
      careful: 'すべての予想を覚えています。ナンプレの研究で先も読めます。',
      clever: 'すべての予想を覚えていて、先も読みます。',
    },
    par: (guesses) => ({
      label: `標準：${guesses}回`,
      about: '回数が少ないほど中身が増え、最大で2倍。多いほど減り、最少で半分です。',
    }),
    alone: {
      label: '手助けなし：×4',
      about: '解読係が何も試さないうちに開けると、中身は4倍です。',
    },
    behind: '錠の中身',
    wants: {
      win: 'パスワードが、ここでの一勝を待っています',
      merge: (tile) => `パスワードが、${tile}以上のタイルを待っています`,
      snake: (bites) => `パスワードが、あと${bites}口を待っています`,
      won: 'ここの一勝はパスワードに届きました',
      idle: 'パスワードはここに用がありません',
    },
  },
  reversi: {
    yours: 'あなたの番です',
    duel: (version) => `バージョン${version}対バージョン${version - 1}。いつでも代われます。`,
    thinking: (version) => `バージョン${version}はまだ考えています`,
    passed: (version) => `バージョン${version}は置く場所がありません。もう一度どうぞ。`,
    stuck: (version) => `置く場所がありません。バージョン${version}が続けます。`,
    won: (yours, theirs) => `${yours}対${theirs}であなたの勝ち！`,
    lost: (yours, theirs) => `${yours}対${theirs}。亀の甲より年の功です。`,
    drawn: (each) => `${each}対${each}。仲よく引き分けです。`,
    stamps: { won: '勝ち', lost: '負け', drawn: '引き分け' },
    next: '次の対局',
    undo: (left) => `待った（${left}）`,
    hinted: (square) => `${square}、このバージョンならここ`,
    you: '自分の石',
    them: '相手の石',
    empty: '空き',
    turns: (discs) => `${discs}個裏返る`,
    score: (yours, theirs) => `自分の石${yours}個、相手の石${theirs}個`,
    plays: (version) => `バージョン${version}にまかせる`,
    styles: {
      any: '空いていれば、どこにでも置きます。',
      many: 'いちばん多く裏返せる場所に置きます。',
      corners: '角が大好き。角の石は二度と裏返りません。',
      ahead: '数手先まで読みます。',
    },
    opponent: '対戦相手',
    tally: (won, played) => `${count(played)}局のうち${count(won)}勝`,
    worth: '石1個が、相手の1秒ぶんの稼ぎ',
    about: '勝てば空きマスも含めた全マス分、負けても引き分けでも自分の石の数だけもらえます。',
    prize: (version) => `バージョン${version}から受け取ったもの`,
  },
  life: {
    empty: '植えないかぎり、ここには何も生えません。',
    left: (cells) => `もう始められます。あと${cells}個置けます。`,
    ready: '全部置きました。あとは本人たちしだいです！',
    running: (step, of, alive) => `${of}ステップ中${step}、生存${alive}`,
    over: (alive, steps) => (alive === 0 ? '全滅です。合掌。' : `${steps}ステップ後、生存${alive}`),
    start: '育てる',
    stop: '止める',
    edit: '最初に戻る',
    clear: '片づける',
    again: '勤務中の組',
    hire: 'こちらを採用',
    hired: '勤務開始！',
    noCrew: '生存者なし',
    cell: (game) => `${game}の細胞`,
    empties: '空き',
    colours: '次に置く細胞の色',
    gardener: {
      label: '庭師',
      about: '勤務中の組をもとに、細胞を1、2個動かすか足すかして、あとは祈ります。',
    },
    seeds: (cells, more) => ({
      label: `細胞：${cells}個`,
      about: more
        ? `最後に${more}個生き残れば、もう1個置けるようになります。`
        : 'これ以上は置けません。細胞にも場所が要ります。',
    }),
    hand: (percent) => ({
      label: `生存1個：+${times(percent)}%`,
      about: `勤務中の細胞1個につき、そのゲームのエージェントの稼ぎが${times(percent)}%増えます。生き残った数が今の組と同じか多ければ自動で交代。少なくても自分で採用できます。`,
    }),
    work: '勤務中',
    nobody: 'まだだれもいません。',
    cells: (cells) => `${cells}個`,
    more: (percent) => `+${times(percent)}%`,
    best: (alive) => `最多生存記録：${alive}個`,
  },
  hooks: {
    heading: 'フック',
    about: 'ひとつのフックがしたことで、次のフックが動くこともあります。',
    title: (hook) => `フック${hook}`,
    when: 'いつ',
    then: '何を',
    event: 'きっかけ',
    effect: 'すること',
    game: 'ゲーム',
    events: {
      win: 'あなたが勝つ',
      clock: '10分たつ',
      crew: 'エージェントが勝つ',
      streak: '5連勝する',
      surge: 'ターボが始まる',
      bought: '何かを買う',
      back: 'あなたが戻る',
      edition: '新バージョンが始まる',
    },
    effects: {
      solve: '盤面を解く',
      work: 'エージェントを急がせる',
      surge: 'ターボ',
      buy: '買えるものを買う',
      focus: 'コンテキストを新しくする',
      edition: '新バージョンを学習',
    },
    brings: {
      solve: (amount) => `報酬の ×${times(amount)}`,
      work: (seconds) => `${duration(seconds)}ぶんの仕事を一気に`,
      surge: (seconds) => `${duration(seconds)}のあいだ`,
      buy: () => '安いものから',
      focus: (seconds) => `新鮮なコンテキスト${duration(seconds)}`,
      edition: () => 'パラメータが2倍になるなら',
    },
    hourly: '留守1時間ごとに',
    next: (hook, relay) => `フック${hook}を起こす、+${times(relay * 100)}%`,
    rest: (seconds) => `${duration(seconds)}休む`,
    unknown: 'まず、これをまた覚える必要があります。',
    write: 'フックを書く',
    free: (hooks) => `あと${hooks}個`,
    full: '先に、フックにできることをもうひとつ増やしましょう。',
    remove: (hook) => `フック${hook}を消す`,
  },
  main: {
    heading: 'パイプライン',
    about: (strength) =>
      `上流のエージェント1体ごとに、下流のゲームの報酬が${times(strength * 100)}%増えます。`,
    pay: (pay) => `報酬 ×${times(pay)}`,
    upstream: (bots) => `上流にエージェント${bots}体`,
    up: (game) => `${game}を上流へ`,
    down: (game) => `${game}を下流へ`,
    off: (game) => `${game}をパイプラインから外す`,
    connect: 'つなぐ',
  },
  research: {
    heading: '研究',
    about: 'ここで使ったトークンは、すべてのゲームに効きます。',
    branches: [
      { name: '推論', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'インターフェース', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'スケール', upgrades: ['studyOffices', 'studyShifts'] },
      { name: '理論', upgrades: ['studyReviews'] },
    ],
    done: '完了',
    after: (name) => `「${name}」のあと`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0
        ? 'パラメータはまだありません。'
        : `パラメータ ${count(points)}。すべての報酬 ×${times(pay)}。`,
    about: '最初からやり直すと、稼いだものがすべてパラメータに変わり、スキルに使えます。',
    next: '次のひとつまで',
    opening: (game, at) => `パラメータ${count(at)}で${game ?? '新しい何か'}が開きます。`,
    gain: (points) => `${count(points)}獲得できます`,
    question: (gain, tools) =>
      `${gain}を得て、最初からやり直しますか？ 在庫、エージェント、アップグレードは初期状態に戻ります。習得済みのスキルは残ります。${tools}`,
    tools: {
      discount: '入手済みの道具は割引価格で買い戻せます。',
      free: '入手済みの道具は無料で取り戻せます。',
      keep: '入手済みの道具はそのまま残ります。',
    },
    coming: '次回の新要素',
    cancel: 'まだ',
    talents: 'スキル',
    unspent: (points) => `残り${count(points)}`,
    price: (points) => `パラメータ${count(points)}`,
    known: '習得済み',
    on: 'オン',
    off: 'オフ',
    learnAll: 'ここを全部習得',
    allKnown: 'すべて習得済み',
    forget: 'すべて忘れる',
    refund: (price, repeat) =>
      `スキルと蓄積したボーナスをすべてリセットして、${price}を取り戻しますか？${repeat ? '何度でもリセットできます。' : 'リセットは各バージョンで1回だけです。'}`,
    branches: [
      { name: 'ツール', about: 'どう遊んでも、クリックが減る' },
      { name: 'マニュアル', about: '自分で遊ぶ人に' },
      { name: 'オートパイロット', about: '任せておく人に' },
      { name: 'ペアプログラミング', about: '両方少しずつの人に' },
    ],
    talent: talents,
  },
  edge: {
    heading: 'いまのところ、ここまでです',
    body: 'この先の新しいゲームは、まだありません。ここからは世代ごとにどんどん時間がかかりますが、続きを作っているあいだ、わざとそうしています。ごゆっくり。なくなるものはありません。',
    how: '続きが出たら知りたい方は、GitHubで Watch、Custom、Releases を選んでください。スターをもらえると、ほかの人もこのゲームを見つけやすくなります。',
    open: 'GitHubを開く',
    close: '続ける',
    slow: 'わざとゆっくりです。続きを作っています。',
    more: '更新情報を見る',
  },
  volume: {
    about: '特性をひとつ永遠に受け継ぎ、バグをひとつ残します。',
    acclaim: (have, needs) => `パラメータ ${count(have)} / ${count(needs)}`,
    pay: (pay) => `前の世代のおかげで、すべての報酬 ×${times(pay)}。`,
    preview: '何が受け継がれる？',
    done: 'この世代は、役目を果たしました。',
    perk: '次の世代が受け継ぐものを選びましょう。ずっと残ります。',
    noPerk: '受け継ぐものは、もうありません。',
    twist: (pay, later) =>
      `残すバグを選びましょう。もう誰も直しません。そのゲームの報酬は、次のバグまで ×${times(pay)}、それからは ×${times(later)}。`,
    noTwist: 'どのゲームにもバグがあります。もう壊すところがありません。',
    born: '生まれつきのもの',
    current: 'バグ',
    yours: '継承',
    next: (pay) => `それからは、すべての報酬 ×${times(pay)}。`,
    reset:
      '次の世代に引き継ぎますか？ 在庫、アップグレード、エージェント、道具は初期状態に戻り、スキルとパラメータはリセットされます。',
    stays: '記憶、シール、受け継いだ特性とバグは残ります。',
    cancel: 'まだ',
    perks: {
      keepsakes: { name: 'チェックポイント', about: '新しいバージョンでも道具が残る。' },
      openDoors: { name: 'ルート権限', about: 'すべてのゲームが最初から開いている。' },
      masters: { name: '事前学習済み', about: 'エージェントが初日からすべての技を知っている。' },
      guild: { name: 'スケールアウト', about: 'どのゲームにも、エージェントの枠があと4つ。' },
      inForm: {
        name: '常時稼働',
        about: 'コンテキストはいつも新鮮、キャッシュはいつも温か。',
      },
      renown: { name: '過剰パラメータ', about: 'もらえるパラメータが2倍。' },
      echo: { name: '再帰', about: 'フックがぐるぐる回れる。2周まで。' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: '記憶',
    about: '絵を思い出し、自分で描くか、エージェントに任せましょう。ずっと残ります。',
    next: '次の記憶',
    of: (set) => `「${set}」より`,
    easel: '思い出し中',
    empty: '忘れた',
    needs: (size) => `${size}の絵が必要`,
    all: (rule) => `6枚そろうと: ${rule}`,
    sets: {
      odds: {
        name: 'がらくた',
        effect: gains('自分で解く盤面'),
        all: '間違えても連勝が減らない。',
        pictures: ['ハート', '家', '傘', 'ボート', 'おばけ', 'ランプ'],
      },
      garden: {
        name: '庭',
        effect: gains('全エージェントの報酬'),
        all: 'どのゲームにもエージェントがあと2体。',
        pictures: ['りんご', 'もみの木', 'チューリップ', 'ちょう', 'サボテン', 'どんぐり'],
      },
      animals: {
        name: 'どうぶつ',
        effect: gains('コパイロットの速さ'),
        all: '回数のある道具が、盤面ごとにもう1回使える。',
        pictures: ['ねこ', 'うさぎ', 'あひる', 'ふくろう', 'かえる', 'ぞう'],
      },
      sea: {
        name: '海',
        effect: (now, next) =>
          now === 0
            ? `留守中、エージェントが${duration(next)}長く働く`
            : `留守中、エージェントが${duration(now)}${now === next ? '' : ` → ${duration(next)}`}長く働く`,
        all: 'エージェントがずっと止まらない。',
        pictures: ['魚', 'くじら', 'かに', 'たこ', 'いかり', '帆船'],
      },
      sky: {
        name: '空',
        effect: gains('パラメータごとの効果'),
        all: '稼いだものが、パラメータの計算で2倍になる。',
        pictures: ['月', '太陽', 'ロケット', '風船', '雨', '飛行機'],
      },
      town: {
        name: '町',
        effect: gains('すべての報酬'),
        all: '前に持っていた道具が無料になる。',
        pictures: ['城', '灯台', '汽車', '風車', 'コーヒー', '時計'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
  howTo: {
    merge: {
      cards: [
        'タイルを一斉にすべらせよう。新しい盤面には砂が必要。',
        '同じ数字がくっつくとシリコンがもらえる。大きいほどたっぷり。',
        (goal) => `${goal}以上でこの盤面の最高記録を更新するたびに1勝。まだまだいける！`,
      ],
      mouse: [['ドラッグ', 'すべらせる']],
      keys: [
        ['←↑↓→ / WASD', 'すべらせる'],
        ['N', '新しい盤面'],
      ],
      touch: [['スワイプ', 'すべらせる']],
    },
    tower: {
      cards: [
        '一番大きな円盤を下にして、印のある棒へ塔を丸ごと移そう。',
        '一番上から取り、空の棒か、より大きい円盤の上に置こう。道具があれば例外も。',
        '少ない手数ほどチップが増える。目標を過ぎても続けられるよ。',
      ],
      mouse: [['棒を順にクリックかドラッグ', '持ち上げる、置く']],
      keys: [
        ['digits', '杭を選んで持ち上げる、置く'],
        ['N', '新しい塔'],
      ],
      touch: [['棒を順にタップかドラッグ', '持ち上げる、置く']],
    },
    snake: {
      cards: [
        '方向を選んで出発。「マイペース」なら一歩ずつ。いきなり逆には進めないよ。',
        '食べるほど長くなり、もらえる電力も増える。自分の体と壁に注意。ぶつかっても電力は手元に残るよ。',
        (goal) => `1回のプレイで${goal}口食べるごとに1勝。盤面を埋めるとさらに1勝！`,
      ],
      mouse: [
        ['ドラッグ', '曲がる'],
        ['クリック', '一時停止、終了後はもう一度'],
      ],
      keys: [
        ['←↑↓→ / WASD', '曲がる'],
        ['スペース', '一時停止、終了後はもう一度'],
        ['N', '新しいプレイ'],
      ],
      touch: [
        ['スワイプ', '曲がる'],
        ['タップ', '一時停止、終了後はもう一度'],
      ],
    },
    sudoku: {
      cards: [
        'どの行にも列にも、すべての数字を1つずつ入れよう。',
        '太枠で囲んだ箱も同じ。空きマスを選んでから数字を選ぼう。',
        '3回間違えると終了。消しゴムで消えた分は数えない。どの問題も推理で解けるよ。',
      ],
      mouse: [['クリック', 'マスを選ぶ']],
      keys: [
        ['←↑↓→', '移動'],
        ['digits', '書く'],
        ['N', '新しい問題'],
      ],
      touch: [['タップ', 'マスを選び、数字を選ぶ']],
    },
    pipes: {
      cards: [
        'タイルを回して水源からすべてのマスに水を通そう。',
        '管の口をつなごう。上下の端からは外に出ないので、そこが狙い目。',
        '回す回数が少ないほど報酬アップ。',
      ],
      mouse: [['クリック', 'タイルを回す']],
      keys: [
        ['←↑↓→', '移動'],
        ['Enter', '回す'],
        ['N', '新しい盤面'],
      ],
      touch: [['タップ', 'タイルを回す']],
    },
    nonogram: {
      cards: [
        '数字は連続して塗るマスの数。縦も横も書かれた順に読もう。',
        'かたまりの間は1マス以上空けよう。バツは目印。もう一度つけると消せるよ。',
        '3マス塗り間違えると終了。消しゴムで消えた分は数えない。',
      ],
      mouse: [
        ['クリックかドラッグ', '選んだ道具を使う'],
        ['右クリック', '「塗る」と「バツ」を一度だけ入れ替える'],
      ],
      keys: [
        ['←↑↓→', '移動'],
        ['Enter', '選んだ道具を使う'],
        ['X', 'バツをつける・消す'],
        ['N', '新しい絵'],
      ],
      touch: [
        ['タップ', '選んだ道具を使う'],
        ['長押し', '「塗る」と「バツ」を一度だけ入れ替える'],
      ],
    },
    arrows: {
      cards: [
        '矢印を先端の向きに飛ばして、全部盤面から出そう。',
        'まずは通り道を空けよう。ぶつかると連鎖が切れることがある。',
        '今の一手で道が開いた矢印を続けて飛ばそう。連鎖するほど報酬アップ。',
      ],
      mouse: [['クリック', '飛ばす']],
      keys: [
        ['←↑↓→', '移動'],
        ['Enter', '飛ばす'],
        ['N', '新しい盤面'],
      ],
      touch: [['タップ', '飛ばす']],
    },
    password: {
      cards: [
        'ゲームの並び順を当てます。1枠に1つ、同じゲームは1回まで。開けると、そのゲームのエージェントが一気に仕事を片づけます。',
        '答えを送ったら、選んだゲームでそれぞれ1勝が必要です。エージェントに任せても、盤面を開いて先に勝ってもOK。',
        'ゲームも位置も合っている数と、ゲームは合っていて位置だけ違う数がわかります。どれがどれか？ そこは秘密です。',
      ],
      mouse: [
        ['クリック', '枠を選び、ゲームを選ぶ'],
        ['ドラッグ', 'ゲームを動かす'],
        ['盤面をクリック', '開いて自分で勝つ'],
      ],
      keys: [
        ['digits', 'ゲームを入れる'],
        ['←→', '枠を選ぶ'],
        ['Enter', '試す'],
        ['Backspace / Del', 'ゲームを外す'],
        ['N', '正解したら次の鍵へ'],
      ],
      touch: [
        ['タップ', '枠を選び、ゲームを選ぶ'],
        ['盤面をタップ', '開いて自分で勝つ'],
      ],
    },
    reversi: {
      cards: [
        '自分の石と新しく置く石で、相手の石を挟みます。縦、横、斜め、どの向きでも一直線ならOK。',
        '挟んだ石は全部裏返ります。置けないと自動でパス。両者とも置けなくなったら、石が多い方の勝ちです。',
        '自分の石1個につき、相手の1秒分の稼ぎがもらえます。勝てば空きマスまで全部いただきです。',
      ],
      mouse: [
        ['クリック', '石を置く'],
        ['ホバー', '裏返る石を見る'],
      ],
      keys: [
        ['←↑↓→', '移動'],
        ['Enter', '石を置く'],
        ['N', '次の対局'],
      ],
      touch: [['タップ', '石を置く']],
    },
    life: {
      cards: [
        '細胞は1個から始められます。同じ色でもう一度選ぶと取り除き、違う色なら塗り替えます。',
        'ご近所は2個か3個でちょうどいい。少ないと寂しくて、多いと窮屈で死にます。空きマスの周りにちょうど3個いると、新しい細胞が生まれます。',
        '100ステップ後に生き残った細胞は、そのゲームのエージェントを手伝えます。今の組と同数以上なら、面接なしで即採用。',
      ],
      mouse: [['クリック', '細胞を置く、塗り替える、取り除く。実行中は初期配置に戻る']],
      keys: [
        ['←↑↓→', '移動'],
        ['digits', '色を選ぶ'],
        ['Enter', '細胞を置く、塗り替える、取り除く。実行中は初期配置に戻る'],
        ['S', '育てる、止める'],
      ],
      touch: [['タップ', '細胞を置く、塗り替える、取り除く。実行中は初期配置に戻る']],
    },
  },
}

export default words
