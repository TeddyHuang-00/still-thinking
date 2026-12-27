import type { Perk, SetView, Talent } from '../engine/protocol'
import type { Effect } from './en'
import type { Later } from './en-later'
import { count, duration, price, times } from './format'
import { multiplies } from './zh'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `${what} ×${times(now)}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: '手感火热', about: '每连赢一盘，你的收益加 5%，最高 ×2。' },
  rested: { name: '养精蓄锐', about: '休息一晚，攒下一小时的专注，你的盘面收益 ×4。' },
  nerve: { name: '大心脏', about: '踩雷只丢一半收成。每次获胜，连胜算两次。' },
  secondNature: { name: '肌肉记忆', about: '防爆盾、锤子、急刹车之类，每盘多用一次。' },
  virtuoso: { name: '炉火纯青', about: '连胜加成最高可到 ×3。' },
  momentum: { name: '惯性', about: '你不插手，机器人会越干越快，4 小时内涨到 ×9。' },
  nightShift: { name: '夜班', about: '你离开后，机器人能多干一倍的时间。' },
  veterans: { name: '老班底', about: '开局解锁所有游戏，每个自带两个机器人。' },
  foreman: { name: '工头', about: '便宜的升级，它自己就买了。' },
  longHaul: { name: '持久战', about: '惯性继续往上涨，一天内可到 ×13。' },
  apprentices: { name: '带徒弟', about: '你赢一盘，那个游戏的机器人一小时内收益 ×2.5。' },
  sharedNotes: { name: '共享笔记', about: '你赢一盘，额外拿到那个游戏的机器人一分钟的收益。' },
  rounds: { name: '轮着来', about: '换个游戏玩，在赢之前你的盘面收益 ×2。' },
  openLessons: { name: '公开课', about: '你赢一盘，所有游戏的机器人都跟着学。' },
  duet: { name: '二重奏', about: '帮手独自干活时，也拿全额收益。' },
}

/** The words for what comes much later, which are fetched with those pages. */
export const zh: Later = {
  merge: {
    heading: (number) => `2048 第\u00a0${number}\u00a0盘`,
    highest: (tile) => `最大方块：${tile}`,
    stuck: '走不动了。',
    newBoard: (ore) => `花 ${price(ore)} 矿石开新盘`,
    undo: (left) => `悔棋（${left}）`,
    hammer: (left) => `锤子（${left}）`,
    smash: '点一个方块，把它砸掉。',
    tile: (value) => `砸掉 ${value}`,
    wild: '星星',
    slide: { left: '往左滑', up: '往上滑', down: '往下滑', right: '往右滑' },
    board: '2048 盘面',
    row: (row, cells) => `第 ${row} 行：${cells.join('，')}`,
    empty: '空',
  },
  tower: {
    heading: (number) => `汉诺塔 第\u00a0${number}\u00a0座`,
    playing: (moves, fewest) => `已走 ${count(moves)} 步，最少 ${count(fewest)} 步`,
    done: (moves, fewest) =>
      moves < fewest
        ? `只用了 ${moves} 步，比最少还少！`
        : moves === fewest
          ? `完美：${moves} 步搬完`
          : `${moves} 步搬完，最少只要 ${fewest} 步。`,
    stamp: '搬完了',
    newTower: '新的一座',
    disks: (height) => `${height} 层`,
    fewer: '减一层',
    more: '加一层',
    undo: '悔棋',
    loose: (left) => `还能通融 ${left} 次`,
    board: '汉诺塔',
    peg: (number, disks, lifted, goal) =>
      `第 ${number} 根柱子${goal ? '（目标）' : ''}，${disks.length === 0 ? '空' : `从下往上是 ${disks.join('、')} 号盘`}${lifted ? '，最上面的已拿起' : ''}`,
    hint: { from: '，下一步从这里拿', to: '，下一步放到这里' },
  },
  snake: {
    heading: (number) => `贪吃蛇 第\u00a0${number}\u00a0局`,
    fresh: '选个方向就出发。',
    bites: (bites) => `${count(bites)} 口`,
    paused: '已暂停，转个弯就继续。',
    braked: '好险！挑一条出路吧。',
    shed: '丢了半条尾巴，继续！',
    crashed: (bites) => `哎哟！这局吃了 ${bites} 口。`,
    full: '整个场地都被你填满了！',
    stamp: '满场',
    speed: '速度，以及每一口的收益',
    speeds: { own: '随我', slow: '慢', normal: '普通', fast: '快速', frantic: '疯狂' },
    choice: (speed, pay) => `${speed} ×${times(pay)}`,
    newRun: '新的一局',
    pause: '暂停',
    turn: { left: '向左', up: '向上', down: '向下', right: '向右' },
    headings: { left: '左', up: '上', down: '下', right: '右' },
    court: (side) => `贪吃蛇场地，${side} × ${side}`,
    place: (row, column) => `第 ${row} 行第 ${column} 列`,
    situation: (head, heading, food) => `蛇头在${head}，朝${heading}。食物在${food.join('和')}。`,
  },
  sudoku: {
    heading: (number) => `数独 第\u00a0${number}\u00a0题`,
    playing: (empty) => `还剩 ${empty} 格`,
    slips: (slips, most) => `填错 ${slips} / ${most}`,
    won: '解开了！',
    lost: '错了三次。填对的部分还是有一点收益。',
    stamp: '全对',
    newGrid: '新的一题',
    size: '题目大小',
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
    grade: '难度',
    grades: ['简单', '费脑', '困难', '地狱'],
    choice: (grade, pay) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: '数字',
    mode: '铅笔',
    modes: { write: '填数', cross: '划掉', stamp: (left) => `印章（${left}）` },
    digit: (digit, left) => (left === 0 ? `${digit}，已填完` : `${digit}，还剩 ${left} 个`),
    board: (side) => `数独，${side} × ${side}`,
    cell: (row, column, contents) => `第 ${row} 行第 ${column} 列，${contents}`,
    contents: {
      given: (digit) => `${digit}，题目给的`,
      written: (digit) => `${digit}`,
      empty: '空',
      marks: (digits) => `空，可能是 ${digits.join('、')}`,
      wrong: (digits) => `不是 ${digits.join('、')}`,
    },
  },
  pipes: {
    heading: (number) => `接水管 第\u00a0${number}\u00a0盘`,
    playing: (dry, turns, fewest) =>
      `还差 ${dry} 格 · 已转 ${count(turns)} 次，最少 ${count(fewest)} 次`,
    done: (turns, fewest) =>
      turns < fewest
        ? `只转了 ${turns} 次，原本要 ${fewest} 次！`
        : turns === fewest
          ? `完美：转了 ${turns} 次`
          : `转了 ${turns} 次，最少只要 ${fewest} 次。`,
    stamp: '通水',
    newBoard: '新的一盘',
    size: '盘面大小',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: '工具',
    tools: { right: '右转', left: '左转', rubber: (left) => `橡皮管（${left}）` },
    board: (width, height) => `接水管，宽 ${width} 格，高 ${height} 格`,
    sides: ['上', '右', '下', '左'],
    leads: (sides) => `通向${sides.join('、')}`,
    rubber: '橡皮管',
    dry: '没水',
    wet: '有水',
    cell: (row, column, pipe, state) => `第 ${row} 行第 ${column} 列，${pipe}，${state}`,
  },
  nonogram: {
    heading: (number) => `数织 第\u00a0${number}\u00a0幅`,
    playing: (left) => `还要画 ${left} 格`,
    unsure: '有些线索看不到',
    slips: (slips, most) => `画错 ${slips} / ${most}`,
    won: '画好了！',
    lost: '错了三次。画对的部分还是有一点收益。',
    stamp: '付印',
    hung: '已挂上',
    newBoard: '新的一幅',
    newPicture: '给画廊画画',
    size: '画的大小',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: '工具',
    tools: { fill: '画', cross: '打叉', roller: (left) => `滚筒（${left}）` },
    board: (side) => `数织，${side} × ${side}`,
    row: '行',
    column: '列',
    clue: (name, line, blocks) =>
      `第 ${line} ${name}：${blocks === null ? '看不到' : blocks.join('、') || '没有'}`,
    roll: (line) => `用滚筒刷：${line}`,
    cell: (row, column, contents) => `第 ${row} 行第 ${column} 列，${contents}`,
    contents: {
      ink: '画了',
      empty: '空',
      guess: '你打了叉',
      slip: '画错了',
      blank: '没动过',
    },
  },
  main: {
    heading: '主管道',
    about: (strength) => `上游每个机器人，让下游游戏的收益 +${times(strength * 100)}%。`,
    pay: (pay) => `收益 ×${times(pay)}`,
    upstream: (bots) => `上游 ${bots} 个机器人`,
    up: (game) => `把${game}往上游移`,
    down: (game) => `把${game}往下游移`,
    off: (game) => `把${game}从主管道拆下来`,
    connect: '接上',
  },
  research: {
    heading: '研究',
    about: '在这里花掉心得，所有游戏都受益。',
    branches: [
      { name: '解法', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: '手法', upgrades: ['studyPractice', 'studyTempo'] },
      { name: '工坊', upgrades: ['studyOffices', 'studyShifts'] },
      { name: '理论', upgrades: ['studyReviews'] },
    ],
    done: '已完成',
    after: (name) => `需要先研究${name}`,
  },
  progress: {
    acclaim: (points, pay) =>
      points === 0 ? '你还没有声望。' : `声望 ${count(points)}，一切收益 ×${times(pay)}。`,
    about: '从头再来一版，把赚到的一切换成声望，再用声望学天赋。',
    next: '距离下一点声望',
    opening: (game, at) => `声望达到 ${count(at)} 时，解锁${game}。`,
    gain: (points) => `可得 ${count(points)} 点`,
    question: (points) =>
      `从头再来，换取 ${count(points)} 点声望？资源、升级和机器人都会清空。用过的工具可以低价买回。`,
    coming: '下一版会有',
    cancel: '再等等',
    talents: '天赋',
    unspent: (points) => `还有 ${count(points)} 点可用`,
    price: (points) => `${count(points)} 声望`,
    known: '已学会',
    allKnown: '全部学会',
    forget: '重置天赋',
    branches: [
      { name: '动手', about: '适合自己玩' },
      { name: '机器', about: '适合挂着' },
      { name: '搭档', about: '两样都来一点' },
    ],
    talent: talents,
  },
  volume: {
    about: '完成这一辑，留下一项传承，再带着新花样继续。',
    acclaim: (have, needs) => `声望 ${count(have)} / ${count(needs)}`,
    pay: (pay) => `前几辑的积累，让一切收益 ×${times(pay)}。`,
    preview: '我会得到什么？',
    done: '这一辑完成了！',
    perk: '选一项传承，永久保留。',
    noPerk: '所有传承都已经到手。',
    twist: (pay) => `选一个花样。那个游戏的收益 ×${times(pay)}。`,
    current: '花样',
    yours: '传承',
    next: (pay) => `从此一切收益 ×${times(pay)}。`,
    question: '从头开始？只有画和传承会留下。',
    cancel: '再等等',
    perks: {
      keepsakes: { name: '传家宝', about: '出新版时，工具都留着。' },
      openDoors: { name: '门户大开', about: '所有游戏一开始就解锁。' },
      masters: { name: '名师出高徒', about: '机器人第一天就什么都会。' },
      guild: { name: '行会', about: '每队机器人多四个位置。' },
      inForm: { name: '状态爆表', about: '专注不会消退，惯性一直拉满。' },
      renown: { name: '名声在外', about: '声望翻倍。' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: '画廊',
    about: '买下一幅画，自己画，或者交给机器人。画好就永远挂在这里。',
    next: '下一幅',
    price: (plates) => `${price(plates)} 雕版`,
    of: (set) => `${set}系列`,
    easel: '正在画',
    empty: '空画框',
    needs: (size) => `需要先解锁 ${size} 的画`,
    all: (rule) => `集齐六幅：${rule}`,
    sets: {
      odds: {
        name: '杂货铺',
        effect: gains('手动盘面收益'),
        all: '出错不再影响连胜。',
        pictures: ['爱心', '房子', '雨伞', '小船', '幽灵', '台灯'],
      },
      garden: {
        name: '花园',
        effect: gains('所有机器人收益'),
        all: '每队多两个机器人。',
        pictures: ['苹果', '杉树', '郁金香', '蝴蝶', '仙人掌', '橡果'],
      },
      animals: {
        name: '动物',
        effect: gains('帮手速度'),
        all: '限次数的工具，每盘多用一次。',
        pictures: ['猫', '兔子', '鸭子', '猫头鹰', '青蛙', '大象'],
      },
      sea: {
        name: '海洋',
        effect: (now, next) =>
          now === 0
            ? `你离开后，机器人多干 ${duration(next)}`
            : `你离开后，机器人多干 ${duration(now)}${now === next ? '' : ` → ${duration(next)}`}`,
        all: '机器人永远不停工。',
        pictures: ['鱼', '鲸鱼', '螃蟹', '章鱼', '船锚', '帆船'],
      },
      sky: {
        name: '天空',
        effect: gains('声望的效果'),
        all: '换算声望时，赚到的都算两倍。',
        pictures: ['月亮', '太阳', '火箭', '气球', '雨', '飞机'],
      },
      town: {
        name: '小镇',
        effect: gains('一切收益'),
        all: '用过的工具免费买回。',
        pictures: ['城堡', '灯塔', '火车', '风车', '咖啡', '时钟'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
}
