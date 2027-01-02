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
  mines: '输掉一盘才会炸掉一半。',
  sudoku: '一题填砸了，悄悄减半。',
  nonogram: '一幅画砸了就减半，艺术圈很残酷。',
}

/** Where each game is played, as far as anybody can tell. */
const places: Record<Play, string> = {
  mines: '采石场',
  merge: '精炼厂',
  tower: '晶圆厂',
  snake: '发电站',
  sudoku: '图书馆',
  pipes: '交换机房',
  nonogram: '暗房',
  arrows: '中控室',
  password: '档案室',
  reversi: '竞技场',
  life: '温室',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable: '存档升级所需的文件没能加载，请检查网络后重试',
  notASave: '这段文字不是存档',
  damaged: '存档已经损坏',
  tooOld: '存档太旧，这个版本读不了',
  storage: '浏览器无法更新备份设置，请检查存储空间后重试',
  tooNew: '存档来自更新的版本',
}

const words: Text = {
  style: {
    names: { digits: 4, all: [...'万亿兆京垓秭穰沟涧正载极'] },
    units: ['天', '小时', '分', '秒'],
    gap: '',
  },
  title: '思考中',
  kind: '放置解谜游戏',
  about: ['AI 还在思考？', '先解两道题，再让智能体接班。'],
  records: '日志',
  pages: '页面',
  loading: '思考中',
  notSaving: '浏览器暂时无法存档。关掉游戏前，请到菜单的存档页下载一份。',
  elsewhere: {
    heading: '游戏已经在另一个标签页打开了',
    body: '同一时间只能在一个标签页里玩，这样进度才不会乱。',
    action: '改在这里玩',
  },
  unreadable: {
    confirm: '覆盖这份存档',
    heading: '存档打不开',
    body: (problem) =>
      `${problems[problem]}。原来的存档没有动过。新游戏会覆盖它，想留着就先复制一份。`,
    copy: '复制存档',
    startOver: '开始新游戏',
  },
  crashed: {
    heading: '游戏停止运行了',
    body: '刷新后会从上次成功存档的地方继续，最近几步可能没存上。',
    action: '刷新',
  },
  missing: {
    retry: '重试',
    heading: '这一页没能加载出来',
    body: '检查一下网络，再试一次。',
    action: '刷新',
  },
  update: {
    heading: '新版本',
    body: '游戏有新版本了，刷新一下就好，进度不会丢。',
    action: '刷新',
    later: '稍后',
  },
  menu: {
    report: '反馈',
    open: '菜单',
    close: '关闭',
    language: '语言',
    mute: '关闭声音',
    unmute: '打开声音',
    copied: (file, at) => `已写入 ${file}，${at}`,
    notCopied: (file) => `没有写入 ${file}`,
  },
  fetching: { theme: '正在取主题', failed: '主题没有取到，是不是断网了？' },
  games: {
    mines: '扫雷',
    merge: '2048',
    tower: '汉诺塔',
    snake: '贪吃蛇',
    sudoku: '数独',
    pipes: '接水管',
    nonogram: '数织',
    arrows: '箭头',
    password: '密码',
    reversi: '黑白棋',
    life: '生命游戏',
  },
  place: (game, number) => `${places[game]} #${number}`,
  lead: (name) => `${name}：`,
  within: (name) => name,
  discard: {
    question: '这一盘还没玩完，要放弃吗？',
    confirm: '放弃',
    cancel: '继续玩',
  },
  next: { board: (label) => `下一盘：${label}`, now: '立即' },
  stock: {
    ore: '沙子',
    alloy: '硅料',
    hours: '芯片',
    charge: '电量',
    insight: 'Token',
    flow: '带宽',
    plates: '像素',
    signals: '信号',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/秒`),
  amount,
  price,
  shop: {
    see: (name) => `看看第一个升级「${name}」`,
    quartz: '这沙子身价涨了！',
    tools: '工具',
    numbers: '升级',
    owned: '使用中',
    more: (tools) => `再看 ${tools} 件`,
    fewer: '收起工具',
    affordable: (n) => `${n} 件买得起`,
    again: '恢复',
    free: '免费',
    level: (level, highest) =>
      highest === null || highest > 6 ? `${level} 级` : `${level} / ${highest}`,
    soon: (seconds) => `还要 ${duration(seconds)}`,
    buyAll: (things) => `全部接受（${things}）`,
    queue: {
      heading: '队列',
      remove: (name, game) => `移出队列：${game}的${name}`,
      listed: (tool) => (tool ? '已排队' : '自动续买'),
    },
  },
  bots: {
    heading: (bots) => (bots === 1 ? '你的智能体' : `你的 ${bots} 个智能体`),
    shift: (seconds) => (seconds === null ? '离开后不限时' : `离开后最多工作 ${duration(seconds)}`),
    waiting: '在等沙子',
    boards: '你玩什么，它们玩什么',
    merging: '开新盘要用的沙子',
    mergingOptions: { yes: '智能体随便用', no: '给我留着' },
    momentum: (multiplier) => `缓存预热 ×${times(multiplier)}`,
    example: (multiplier) => `跟你的工具学的 ×${times(multiplier)}`,
    main: (multiplier) => `流水线 ×${times(multiplier)}`,
    trained: (seconds) => `你带的徒弟，还剩 ${duration(seconds)}`,
  },
  howTo: {
    open: '玩法说明',
    close: '开始玩',
    tools: '你的工具',
    mines: {
      cards: [
        '挖完所有安全格就能赢沙子。踩雷了也不白挖，清出来的地盘照样算钱。',
        '数字表示周围有几颗雷，斜角也算。',
        '插不插旗都行。每一盘都能靠推理过关。',
      ],
      mouse: [
        ['左键', '使用选中的工具'],
        ['右键', '插旗'],
      ],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '使用选中的工具'],
        ['F', '插旗'],
        ['N', '新的一盘'],
      ],
      touch: [
        ['轻点', '使用选中的工具'],
        ['长按', '挖开模式下插旗，其他模式下挖开'],
      ],
    },
  },
  tip: {
    close: '知道了',
    places: { above: '上方', below: '下方', left: '左边', right: '右边', near: '本页' },
  },
  noHelp: {
    label: '不用帮忙',
    note: '只在你看着这盘时生效。切换游戏或离开这个标签页，已开启的帮手就会接着玩。离线收益照常结算。',
    off: '提示、特殊工具和失误保护已关闭。开局加成从下一盘起停用。',
    tower: '从头搭塔，每次只搬一片。离开这盘，单人挑战就结束了。',
    paused: '开启「不用帮忙」时暂停。',
    fresh: '从头开始',
  },
  helper: '副驾',
  power: {
    plugHand: '给我的盘面通电',
    plugCrew: '给这些智能体通电',
    hand: (voltage, takes) => `收益 ×${times(voltage)}，占用贪吃蛇 ${takes * 100}% 的电量`,
    crew: (voltage, takes) => `速度 ×${times(voltage)}，占用贪吃蛇 ${takes * 100}% 的电量`,
    surge: (pay) => `超频 ×${times(pay)}`,
    forCharge: '消耗电量',
    left: (seconds) => `还剩 ${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds} 秒` : `${seconds / 60} 分钟`),
    price,
    charge: ' 电量',
    balanced: '由负载均衡决定',
  },
  gained: (name, value) => `+${amount(value)} ${name}`,
  chips: {
    pay: (by) => ({
      label: `收益 ×${times(by)}`,
      about: '你自己的盘面能赚多少。升级越多、智能体越多，它就越高。',
    }),
    streak: (wins, risky) => ({
      label: `连胜 ${wins}`,
      about: `连胜值每加 1，你的盘面收益就多 5%。${(risky && halves[risky]) ?? '在这里怎么玩都不会掉，放心。'}`,
    }),
    focus: (seconds) => ({
      label: `全新上下文 ${duration(seconds)}`,
      about: '你休息得很好。这段时间里，你的盘面收益 ×4。',
    }),
    eraser: (erasers) => ({
      label: `橡皮 ×${erasers}`,
      about: '这盘还能擦掉这么多次失误。擦掉的既不计次，也不扣收益。',
    }),
    fuse: (fuses) => ({
      label: `防爆盾 ×${fuses}`,
      about: '这盘还能替你挡这么多颗雷。踩到的雷会自动插旗。',
    }),
    combo: (by) => ({
      label: `连击 ×${times(by)}`,
      about: '有合并就涨，最高 ×3。没有合并则减半。',
    }),
    rescue: (rescues) => ({
      label: `垃圾回收 ×${rescues}`,
      about: '卡死时自动清掉一批小方块，撤销记录也会一起清空。',
    }),
    stars: (highest) => ({
      label: `星星上限 ${highest}`,
      about: '星星最大能和这个数合并，再大就高攀不起了。至于两颗星星，谁也不服谁。',
    }),
    flawless: (by) => ({
      label: `一步不差 ×${times(by)}`,
      about: '步数不超过目标，下座塔的加成就涨，最高 ×3。超出目标才搬完，下次加成重置。',
    }),
    twist: (name, about) => ({ label: `bug：${name}`, about }),
    easel: {
      label: '一段记忆',
      about: '画完这一幅，你就再也不会忘记它。',
    },
    patches: (tiles) => ({
      label: `补丁 ×${tiles}`,
      about: '每盘最多可以有这么多格没通水。',
    }),
    grace: (taps) => ({
      label: `软失败 ×${taps}`,
      about: '这盘点到被挡住的箭头，还有这么多次机会保住连锁。',
    }),
    solved: (boards) => ({
      label: `解开 ${count(boards)} 盘`,
      about: '历代版本里你过的关，副驾帮忙过的也算。',
    }),
    best: (tile) => ({ label: `最高 ${tile}`, about: '你合出过的最大方块。' }),
    longest: (bites) => ({ label: `最多 ${bites} 口`, about: '你一局里吃过的最多口数。' }),
    brakes: (stops) => ({
      label: `断点 ×${stops}`,
      about: '本局还能自动刹车的次数。用完就得靠自己了，下局补满。',
    }),
    skins: (skins) => ({
      label: `崩溃恢复 ×${skins}`,
      about: '这局还能救场这么多次。撞了就缩短尾巴，直到能走为止。每一口的收益照旧。',
    }),
  },
  away: {
    heading: '你不在的时候',
    about: (seconds, worked) =>
      worked < seconds
        ? `你离开了 ${duration(seconds)}，智能体干了其中的 ${duration(worked)}。`
        : `你离开了 ${duration(seconds)}，智能体一刻也没停。`,
    before: '购买和重置前的收支',
    spent: (sand) => `智能体为开 2048 新局花了 ${amount(sand)} 沙子，已经从上面的收支里扣除了。`,
    bought: '替你买了',
    versions: (versions) => `期间自动开始了 ${versions} 个新版本。`,
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: '继续',
  },
  mines: {
    haul: (ore) => `收成：${amount(ore)} 沙子`,
    bank: (ore) => `落袋 ${amount(ore)} 沙子`,
    next: (bonus) => `下一盘收益 ×${times(bonus)}`,
    fresh: '随便挖，第一下一定安全。',
    playing: (safe, flags, mines) =>
      flags > mines
        ? `旗插多了 · ${flags}/${mines}`
        : `还剩 ${safe} 个安全格 · 旗 ${flags}/${mines}`,
    won: '解开了！',
    lost: '那是颗雷。',
    stamp: '已扫清',
    size: '雷区大小',
    sizes: { small: '小', medium: '中', large: '大', huge: '特大', expert: '专家' },
    density: '雷量',
    densities: { few: '少', usual: '适中', many: '多' },
    choice: (name, pay) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: '工具',
    tools: { dig: '挖开', flag: '插旗' },
    blast: (left) => `爆破（${left}）`,
    newBoard: '新的一盘',
    board: (width, height) => `扫雷盘面，宽 ${width} 格，高 ${height} 格`,
    square: (row, column, contents) => `第 ${row} 行第 ${column} 列，${contents}`,
    contents: {
      covered: '没挖开',
      glitter: '没挖开的水晶',
      flag: '插了旗',
      mine: '雷',
      exploded: '你挖到的雷',
      wrongFlag: '旗插错了',
      open: (near) => (near === 0 ? '空地' : `${near}`),
    },
  },
  twists: {
    mines: { name: '没做边界检查', about: '左右相通，上下相连，数字也会跨过去数。' },
    merge: { name: '鼠标连点', about: '每滑一次，冒出两个新方块。' },
    tower: { name: '网线太短', about: '圆盘只能搬到相邻的柱子上。' },
    snake: {
      name: '正负号写反',
      about: '吃到东西后，只要蛇尾有路可走，头尾就会对调。前方没几步路时会自动暂停。',
    },
    sudoku: { name: '需求又加了', about: '两条对角线上，每个数字也只出现一次。' },
    pipes: { name: '本地回环', about: '左右两边相通，上下两边仍是尽头。' },
    nonogram: { name: '数据缺失', about: '问号表示线索缺失。别把它当成零，看看别的行和列。' },
    arrows: { name: '死锁', about: '有些箭头两两绑在一起，要走一起走。' },
  },
  steps: {
    page: '训练',
    edition: (number) => `版本\u00a0${number}`,
    newEdition: '训练新版本',
    volume: (number) => `第\u00a0${number}\u00a0代`,
    newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
  },
  copied: '已复制',
  copyFailed: '浏览器不允许复制',
}

export default words
