import type { SaveProblem, Upgrade } from '../engine/protocol'
import type { Effect, Sold, Text } from './en'
import { amount, count, duration, price, times } from './format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`
const crew: Effect = (now, next) => (now === 0 ? '自己会玩，昼夜不停' : `${now} → ${next} 个`)
const pace: Effect = (now, next) => `每秒 ${times(now)} → ${times(next)} 步`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const every = (moves: number) =>
  moves < 1 ? `每 ${times(1 / moves)} 秒一步` : `每秒 ${times(moves)} 步`

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: '富矿', effect: multiplies('矿石') },
  minesCrew: { name: '雇机器人', effect: crew },
  minesPace: { name: '机器人提速', effect: pace },
  minesLogic: {
    name: '教它推理',
    effect: levels('机器人一次看懂一个数字', '机器人会对照两个数字', '机器人会挑最稳的地方猜'),
    tip: '机器人变聪明了。你自己盘面上的帮手也一起学会了。',
  },
  minesChord: {
    name: '一键开格',
    effect: () => '一次挖开数字周围的所有格子',
    tip: '先把数字周围的雷插上旗，再点数字本身，剩下的格子就全开了。',
  },
  minesFlags: {
    name: '自动插旗',
    effect: () => '明摆着的雷，自动插旗',
    tip: '数字周围只剩雷的时候，旗会自己插好。',
  },
  minesChain: {
    name: '连锁',
    effect: () => '连赢几盘，收益最高 ×3',
    tip: '赢来的矿石先攒成一笔收成。记得及时落袋，踩一颗雷就全没了。',
  },
  minesPlots: {
    name: '更大的雷区',
    effect: levels(
      '解锁中号雷区，机器人也能用',
      '解锁大号雷区，机器人也能用',
      '解锁特大号雷区，机器人也能用',
      '专家雷区：16 × 30，99 颗雷',
    ),
    tip: '在盘面下方选大小。机器人的大小在更下面单独选。',
  },
  minesFuse: {
    name: '防爆盾',
    effect: (_, next) => `每盘能扛 ${next} 颗雷`,
    tip: '踩到雷时，雷会变成一面旗。每盘重新计数。',
  },
  minesOpening: {
    name: '开门红',
    effect: (_, next) => `开局就有 ${next} 片空地`,
    tip: '每个新盘面一开始就挖开了一部分。',
  },
  minesSweep: {
    name: '自动挖格',
    effect: () => '明摆着安全的格子自己打开',
    tip: '看一个数字就能确定的，全都自动完成。难的地方留给你。',
  },
  minesHelper: {
    name: '帮手',
    effect: (_, next) => `替你走有把握的步，${every(next)}`,
    tip: '只要页面开着，它就在你的盘面上干活。机器人会什么，它就会什么。',
  },
  minesVeins: {
    name: '闪光格',
    effect: (_, next) => `每盘有 ${next} 个格子当场付钱`,
    tip: '闪光的格子一定安全，挖开立刻到账。',
  },
  minesBlast: {
    name: '炸药',
    effect: (_, next) => `每盘 ${next} 次，炸开 3 × 3 的区域`,
    tip: '选好爆破，再点一个格子。炸到的雷会变成旗。',
    key: 'B',
  },
  minesDensity: {
    name: '雷量自选',
    effect: () => '雷少轻松，雷多矿石多',
    tip: '雷少打得快，雷多赚得多。无论选哪个，都不用靠猜。',
  },
  minesNext: {
    name: '一盘接一盘',
    effect: () => '帮手会自己开下一盘',
    tip: '帮手现在会一盘接一盘地打，连锁满了还会自动落袋。',
  },
  mergeDesk: { name: '解锁 2048', effect: () => '新游戏，产出合金' },
  mergeYield: { name: '精良模具', effect: multiplies('合金') },
  mergeCrew: { name: '雇机器人', effect: crew },
  mergePace: { name: '机器人提速', effect: pace },
  mergeLogic: {
    name: '教它策略',
    effect: levels(
      '机器人会把方块往角落里推',
      '机器人每一步都先试走一下',
      '机器人会考虑下一个方块',
      '机器人在拥挤时看得更远',
    ),
    tip: '机器人变聪明了。你自己盘面上的帮手也一起学会了。',
  },
  mergeGrid: {
    name: '5 × 5 盘面',
    effect: () => '有地方合出大得多的数',
    tip: '下一盘起有 25 个格子。机器人开新盘时也会换。',
  },
  mergeUndo: {
    name: '悔棋',
    effect: levels('可以收回一步', '每盘可以收回 3 步', '每盘可以收回 9 步'),
    tip: '手滑了？用盘面下方的按钮收回来。',
    key: 'U',
  },
  mergeCombo: {
    name: '连击',
    effect: () => '步步都合并，收益最高 ×3',
    tip: '每次滑动只要有合并，连击就涨。没合并则减半。',
  },
  mergeHammer: {
    name: '锤子',
    effect: (_, next) => `每盘可以砸掉 ${next} 个方块`,
    tip: '拿起锤子，再点那个碍事的方块。',
    key: 'H',
  },
  mergeSeeds: {
    name: '起点更高',
    effect: (now, next) => `开局的 ${2 ** (now + 1)} 换成 ${2 ** (next + 1)}`,
    tip: '所有方块刚刚翻了一倍，以后的新方块也更大。',
  },
  mergeRescue: {
    name: '起死回生',
    effect: (_, next) => `走进死局还能继续，每盘 ${next} 次`,
    tip: '走不动的时候，较小的一半方块会消失，你接着玩。',
  },
  mergeHelper: {
    name: '帮手',
    effect: (_, next) => `你一停手，它就接着滑，${every(next)}`,
    tip: '停两秒，它就接手。你滑一下，控制权就回来了。',
  },
  mergeWild: {
    name: '万能块',
    effect: () => '新方块里会混进万能块',
    tip: '星星能和任何方块合并，最大的那个除外。留给大家伙用。',
  },
  mergeNext: {
    name: '一盘接一盘',
    effect: () => '帮手会自己买下一盘',
    tip: '只要矿石够，帮手就会一盘接一盘地玩。',
  },
  towerDesk: { name: '解锁汉诺塔', effect: () => '新游戏，产出工时' },
  towerCrew: { name: '雇机器人', effect: crew },
  towerPace: { name: '机器人提速', effect: pace },
  towerDisks: { name: '更高的塔', effect: (now, next) => `${now} → ${next} 层` },
  towerPeg: {
    name: '第四根柱子',
    effect: () => '高塔能省下大把步数',
    tip: '下一座塔会多一根柱子。10 层只要 49 步，原来要 1,023 步。',
  },
  towerUndo: {
    name: '悔棋',
    effect: () => '想收回几步就收回几步',
    tip: '收回的步数不算数。',
    key: 'U',
  },
  towerGuide: {
    name: '指路箭头',
    effect: () => '箭头标出最好的下一步',
    tip: '箭头朝上的地方拿起，箭头朝下的地方放下。',
  },
  towerFlawless: {
    name: '一步不差',
    effect: () => '连续完美搬完，收益最高 ×3',
    tip: '用最少的步数搬完，加成就涨。多走一步就清零。',
  },
  towerGrip: {
    name: '一把抓',
    effect: (_, next) => `一次能拿 ${next} 层`,
    tip: '下一座塔起，圆盘可以成叠搬。机器人也会。',
  },
  towerHelper: {
    name: '帮手',
    effect: (_, next) => `你一停手，它就接着搬，${every(next)}`,
    tip: '停两秒，它就接手，而且步步都是最优解。',
  },
  towerLoose: {
    name: '通融一下',
    effect: (_, next) => `大盘可以压小盘，每座塔 ${next} 次`,
    tip: '直接试试：把大盘放到小盘上。比最少步数还少，另有奖励。',
  },
  towerNext: {
    name: '搬完再搬',
    effect: () => '帮手会自己摆好下一座塔',
    tip: '帮手现在会一座接一座地搬。',
  },
  snakeDesk: { name: '解锁贪吃蛇', effect: () => '新游戏，产出电量' },
  snakeYield: { name: '更补的食物', effect: multiplies('电量') },
  snakeCrew: { name: '雇机器人', effect: crew },
  snakePace: { name: '机器人提速', effect: pace },
  snakeLogic: {
    name: '教它远见',
    effect: levels('机器人不再钻死胡同', '机器人总给自己留条后路', '机器人能填满整个场地'),
    tip: '机器人变聪明了。你自己场地上的帮手也一起学会了。',
  },
  snakeCourt: {
    name: '更大的场地',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} 格`,
    tip: '下一局起地方更大，每一口也更值钱。',
  },
  snakeSpeed: {
    name: '更快的速度',
    effect: levels('可以选快速，收益 ×1.4', '可以选疯狂，收益 ×2'),
    tip: '在场地下方选速度，随时能换。',
  },
  snakeFood: {
    name: '加餐',
    effect: (_, next) => `场上同时有 ${next + 1} 份食物`,
    tip: '食物多了，下一口总在不远处。',
  },
  snakeGold: {
    name: '大餐',
    effect: () => '每隔几口，出现一颗收益 ×5 的星星',
    tip: '一颗星星顶五口，但它不会等你太久。',
  },
  snakeBrake: {
    name: '急刹车',
    effect: (_, next) => `撞上之前自动停住，每局 ${next} 次`,
    tip: '蛇会在最后一刻停下。别急，慢慢挑条出路。',
  },
  snakeSkin: {
    name: '金蝉脱壳',
    effect: (_, next) => `撞了只丢半条尾巴，每局 ${next} 次`,
    tip: '尾巴短一半，但游戏继续，每一口的收益也不变。',
  },
  snakeHelper: {
    name: '帮手',
    effect: (_, next) => `你一停手，它就接着走，${every(next)}`,
    tip: '停两秒，它就接手。你转个弯，控制权就回来了。',
  },
  snakeOpen: {
    name: '穿墙',
    effect: () => '从一边出去，从对面进来',
    tip: '墙已经打通，能拦住你的只有自己的尾巴。',
  },
  snakeReach: {
    name: '长舌头',
    effect: (_, next) => `隔着 ${next} 格就能吃到`,
    tip: '正前方的食物，没走到就归你了。',
  },
  snakeNext: {
    name: '一局接一局',
    effect: () => '帮手会自己开下一局',
    tip: '帮手现在会一局接一局地玩。',
  },
  plug: {
    name: '插座',
    effect: (_, next) => (next === 1 ? '让机器人或你的盘面通上电' : `${next} 样东西同时通电`),
    tip: '其他游戏的机器人和盘面旁边多了开关，去试试看。',
  },
  voltage: {
    name: '升压',
    effect: (now, next) => `通电效果 ×${times(now)} → ×${times(next)}`,
    tip: '用同样的电量，通了电的东西更卖力。',
  },
  surge: {
    name: '超频',
    effect: (_, next) => `让一个游戏的收益 ×${times(next)}，持续一阵`,
    tip: '在其他游戏的盘面旁边选时长，那个游戏的盘面和机器人都会赚得更多。',
    key: 'C',
  },
  nights: {
    name: '更长的夜班',
    effect: (now, next) => `你离开后，机器人能干 ${now} → ${next} 小时`,
  },
  overtime: { name: '加班', effect: multiplies('所有机器人速度') },
  calendar: { name: '黄道吉日', effect: multiplies('一切收益') },
  queue: {
    name: '购物车',
    effect: (now, next) => (now === 0 ? '攒够了就自动买' : `${now} → ${next} 件`),
    tip: '点一下还买不起的东西，攒够了就自动下单，你不在也一样。升级会一直留在车里，接着买下一级。',
  },
  habits: {
    name: '老习惯',
    effect: () => '用过的工具会自己回来',
    tip: '以后每一版，只要攒够了，工具就会自动买回来。这一条永久有效。',
  },
  sudokuDesk: { name: '数独', effect: () => '产出心得' },
  sudokuYield: { name: '融会贯通', effect: multiplies('心得') },
  sudokuCrew: { name: '雇机器人', effect: crew },
  sudokuPace: { name: '机器人提速', effect: pace },
  sudokuMarks: {
    name: '候选数',
    effect: () => '每个空格都标出可能的数',
    tip: '小字是还可能填的数。切到划掉，可以自己排除。',
    key: 'X',
  },
  sudokuLast: {
    name: '最后一格',
    effect: () => '行、列、宫只剩一格时自动填好',
    tip: '哪一行、哪一列、哪一宫只差一个数，它就自己补上。',
  },
  sudokuGrids: {
    name: '更大的数独',
    effect: levels('解锁 6 × 6，机器人也能用', '解锁 9 × 9，机器人也能用'),
    tip: '在题目下方选大小。大题的收益高得多。',
  },
  sudokuEraser: {
    name: '橡皮',
    effect: (_, next) => `每题原谅 ${next} 次填错`,
    tip: '每题最先填错的几次不算。',
  },
  sudokuHouse: {
    name: '满堂彩',
    effect: () => '填满一行、一列、一宫，当场到账',
    tip: '一个数同时填满好几处，收益比一处一处来高得多。',
  },
  sudokuGrades: {
    name: '更难的题',
    effect: levels('费脑题收益更高', '困难题收益更高', '地狱题收益最高'),
    tip: '在下方选 9 × 9 的难度。再难也不用靠猜。',
  },
  sudokuHelper: {
    name: '帮手',
    effect: (_, next) => `替你填数，${every(next)}`,
    tip: '只要页面开着，它就在你的题上干活。你研究过什么解法，它就会什么解法。',
  },
  sudokuDominoes: {
    name: '多米诺',
    effect: () => '只剩一种可能的格子自动填好',
    tip: '填对一个数，可能带出一整串。',
  },
  sudokuStamp: {
    name: '数字印章',
    effect: (_, next) => `把一个数全部填好，每题 ${next} 次`,
    tip: '选好印章，再点一个数，它的位置就全填上了。',
    key: 'S',
  },
  sudokuNext: {
    name: '一题接一题',
    effect: () => '帮手会自己开下一题',
    tip: '帮手现在会一题接一题地做。',
  },
  studyLines: { name: '区块', effect: () => '逻辑类机器人收益 ×2，数独机器人更聪明' },
  studyPairs: { name: '数对', effect: () => '逻辑类机器人收益 ×2，数独机器人更聪明' },
  studyWings: { name: '双翼', effect: () => '逻辑类机器人收益 ×2，数独机器人更聪明' },
  studyPractice: { name: '熟能生巧', effect: multiplies('手动盘面收益') },
  studyTempo: { name: '节奏', effect: multiplies('帮手速度') },
  studyOffices: { name: '扩建', effect: (now, next) => `每队多 ${next - now} 个机器人` },
  studyShifts: { name: '轮班', effect: multiplies('所有机器人速度') },
  studyReviews: { name: '好评如潮', effect: multiplies('声望的效果') },
  pipesDesk: { name: '接水管', effect: () => '产出流量' },
  pipesYield: { name: '加粗水管', effect: multiplies('流量') },
  pipesCrew: { name: '雇机器人', effect: crew },
  pipesPace: { name: '机器人提速', effect: pace },
  pipesLogic: {
    name: '教它走管',
    effect: levels('机器人会从边缘往里接', '机器人只转方向确定的水管', '机器人一眼看清整个盘面'),
    tip: '机器人少走弯路了。',
  },
  pipesTurn: {
    name: '左右开弓',
    effect: () => '水管也能往左转',
    tip: '右键点击或长按，水管就往左转。',
    key: 'Q',
  },
  pipesSnug: {
    name: '严丝合缝',
    effect: () => '水边的水管如果只有一种接法，会自己转好',
    tip: '把水引到水管旁边。只有一种接法的会自己转好，说不定还会带动下一根。',
  },
  pipesWorks: {
    name: '更大的工程',
    effect: levels(
      '解锁 7 × 9，机器人也能用',
      '解锁 9 × 11，机器人也能用',
      '解锁 11 × 15，机器人也能用',
    ),
    tip: '在盘面下方选大小。大工程的收益高得多。',
  },
  pipesThrift: {
    name: '精打细算',
    effect: () => '转得比预计少，收益最高 ×2',
    tip: '工具替你转的不算次数。能省则省。',
  },
  pipesPressure: {
    name: '水压',
    effect: () => '水一口气冲进许多水管时，当场到账',
    tip: '先把后面全部接好，最后再转那关键的一下。',
  },
  pipesPatch: {
    name: '补丁',
    effect: (_, next) => `允许 ${next} 格没有水`,
    tip: '还差一两格没通水，也算完工。',
  },
  pipesRubber: {
    name: '橡皮管',
    effect: (_, next) => `哪里都能接，每盘 ${next} 根`,
    tip: '选好橡皮管，再点一格。它四面都能进水。',
    key: 'R',
  },
  pipesHelper: {
    name: '帮手',
    effect: (_, next) => `替你转水管，${every(next)}`,
    tip: '只要页面开着，它就在你的盘面上找方向确定的水管来转。',
  },
  pipesNext: {
    name: '一盘接一盘',
    effect: () => '帮手会自己开下一盘',
    tip: '帮手现在会一盘接一盘地接。',
  },
  main: {
    name: '主管道',
    effect: (now, next) =>
      now === 0 ? '一根管子串起三个游戏，机器人互相帮忙' : `${now} → ${next} 个游戏`,
    tip: '上游每个机器人，都会提高下游游戏的收益。最缺什么，就把什么放到最后。',
  },
  nonogramDesk: { name: '数织', effect: () => '产出雕版' },
  nonogramYield: { name: '精雕细刻', effect: multiplies('雕版') },
  nonogramCrew: { name: '雇机器人', effect: crew },
  nonogramPace: { name: '机器人提速', effect: pace },
  nonogramLogic: {
    name: '教它画画',
    effect: levels('机器人先看刚有变化的地方', '机器人从线索最多的地方下笔', '机器人一笔画两格'),
    tip: '机器人变聪明了。你自己画板上的帮手也一起学会了。',
  },
  nonogramCrosses: {
    name: '自动打叉',
    effect: () => '画完的行和列，剩下的格子自动打叉',
    tip: '一行或一列的墨画齐了，其余的格子就会打上叉。',
  },
  nonogramSizes: {
    name: '更大的画',
    effect: levels(
      '解锁 8 × 8，还有新的画集',
      '解锁 10 × 10，还有新的画集',
      '解锁 15 × 15，还有新的画集',
    ),
    tip: '在画板下方选大小。大画的收益高得多。',
  },
  nonogramEraser: {
    name: '橡皮',
    effect: (_, next) => `每幅原谅 ${next} 次画错`,
    tip: '每幅最先画错的几次不算。',
  },
  nonogramLines: {
    name: '一笔一画',
    effect: () => '每画完一行或一列，当场到账',
    tip: '一格同时画完好几条，收益比一条一条来高得多。',
  },
  nonogramRunning: {
    name: '晕染',
    effect: () => '墨会流到所有能确定的格子',
    tip: '画一格，同行同列能确定的格子就跟着画好。',
  },
  nonogramStart: {
    name: '打好底稿',
    effect: (_, next) => `开局就画好 ${next} 条`,
    tip: '每幅画一开始就有几行或几列是画好的。',
  },
  nonogramRoller: {
    name: '滚筒',
    effect: (_, next) => `一次刷完一整条，每幅 ${next} 次`,
    tip: '选好滚筒，再点一行或一列的数字。',
    key: 'R',
  },
  nonogramHelper: {
    name: '帮手',
    effect: (_, next) => `替你画格子，${every(next)}`,
    tip: '只要页面开着，它就在你的画板上找能确定的格子来画。',
  },
  nonogramNext: {
    name: '一幅接一幅',
    effect: () => '帮手会自己开下一幅',
    tip: '帮手现在会一幅接一幅地画。',
  },
  mainStrength: {
    name: '水力',
    effect: (now, next) => `上游每个机器人 +${times(now * 100)}% → +${times(next * 100)}%`,
  },
}

/** Why a save can't be opened. */
const problems: Record<SaveProblem, string> = {
  notASave: '这段文字不是存档',
  damaged: '存档已经损坏',
  tooOld: '存档太旧，这个版本读不了',
  tooNew: '存档来自更新的版本',
}

export const zh: Text = {
  title: '思考中',
  records: '战绩',
  pages: '页面',
  loading: '思考中',
  notSaving: '这个浏览器窗口不让游戏存档，关掉之后进度就没了。',
  elsewhere: {
    heading: '游戏已经在另一个标签页打开了',
    body: '同一时间只能在一个标签页里玩，这样进度才不会乱。',
    action: '改在这里玩',
  },
  unreadable: {
    heading: '存档打不开',
    body: (problem) =>
      `${problems[problem]}。原来的存档没有动过。新游戏会覆盖它，想留着就先复制一份。`,
    copy: '复制存档',
    startOver: '开始新游戏',
  },
  crashed: {
    heading: '游戏停止运行了',
    body: '进度已经保存到最后一步，刷新一下就能继续。',
    action: '刷新',
  },
  missing: {
    heading: '这一页没能加载出来',
    body: '进度已经保存。检查一下网络，然后刷新。',
    action: '刷新',
  },
  menu: {
    open: '菜单',
    close: '关闭',
    language: '语言',
    look: '外观',
    keys: '快捷键',
    keysAbout: '每个游戏的玩法说明里也有它的工具。',
    anywhere: '通用',
    global: [
      ['?', '玩法说明'],
      ['[ ]', '上一页、下一页'],
    ],
    about: '关于',
    story: '写给每一个正在等答案的人：AI 还在思考，你先解两道题。懒得动手，就交给机器人。',
    privacy: '没有广告，没有追踪，不用注册。你的进度只存在这个浏览器里。',
    source: '免费开源，采用 MIT 许可证。',
    code: '源代码',
  },
  save: {
    heading: '存档',
    about: '每走一步，游戏都会自动存在这个浏览器里。复制存档可以留个备份，也可以换个浏览器接着玩。',
    copy: '复制存档',
    paste: '把存档粘贴到这里',
    load: '用它替换当前进度',
    refused: (problem) => `没有替换：${problems[problem]}。`,
    startOver: '重新开始',
    confirm: '清空一切，重新开始',
  },
  games: {
    mines: '扫雷',
    merge: '2048',
    tower: '汉诺塔',
    snake: '贪吃蛇',
    sudoku: '数独',
    pipes: '接水管',
    nonogram: '数织',
  },
  lead: (name) => `${name}：`,
  discard: {
    question: '这一盘还没玩完，要放弃吗？',
    confirm: '放弃',
    cancel: '继续玩',
  },
  stock: {
    ore: '矿石',
    alloy: '合金',
    hours: '工时',
    charge: '电量',
    insight: '心得',
    flow: '流量',
    plates: '雕版',
  },
  rate: (each) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/秒`),
  amount,
  price,
  shop: {
    tools: '工具',
    numbers: '升级',
    owned: '使用中',
    more: (tools) => `再看 ${tools} 件`,
    again: '重新买回',
    free: '免费',
    upgrades,
    level: (level, highest) =>
      highest === null || highest > 6 ? `${level} 级` : `${level} / ${highest}`,
    soon: (seconds) => `还要 ${duration(seconds)}`,
    queue: {
      heading: '购物车',
      remove: (name, game) => `移出购物车：${game}的${name}`,
      listed: (tool) => (tool ? '已加入' : '自动续买'),
    },
  },
  bots: {
    heading: (bots) => (bots === 1 ? '你的机器人' : `你的 ${bots} 个机器人`),
    waiting: '在等矿石',
    plots: '机器人的雷区',
    merging: '开新盘要用的矿石',
    mergingOptions: { yes: '机器人随便用', no: '给我留着' },
    momentum: (multiplier) => `惯性 ×${times(multiplier)}`,
    example: (multiplier) => `跟你的工具学的 ×${times(multiplier)}`,
    main: (multiplier) => `主管道 ×${times(multiplier)}`,
    trained: (seconds) => `你带的徒弟，还剩 ${duration(seconds)}`,
  },
  howTo: {
    open: '玩法说明',
    close: '开始玩',
    tools: '你的工具',
    mines: {
      cards: [
        '挖开所有没有雷的格子。',
        '数字表示周围有几颗雷。',
        '给找到的雷插上旗。这里从来不用靠猜。',
      ],
      mouse: [
        ['左键', '挖开'],
        ['右键', '插旗'],
      ],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '挖开'],
        ['F', '插旗'],
        ['N', '新的一盘'],
      ],
      touch: [
        ['轻点', '挖开'],
        ['长按', '插旗'],
      ],
    },
    merge: {
      cards: [
        '一滑，所有方块一起动。',
        '两个相同的方块合成一个。',
        '每次合并都有合金。数字越大，给得越多。',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', '滑动'],
        ['N', '新的一盘'],
      ],
      touch: [['滑动', '移动方块']],
    },
    tower: {
      cards: ['把整座塔搬到有标记的柱子上。', '一次搬一层，大盘不能压小盘。', '步数越少，收益越高。'],
      mouse: [['点击', '拿起，再放下']],
      keys: [
        ['1 2 3', '按柱子拿放'],
        ['N', '新的一座'],
      ],
      touch: [['轻点', '拿起，再放下']],
    },
    snake: {
      cards: [
        '转向食物。第一次转弯就出发。',
        '吃一口长一截，下一口更值钱。',
        '撞墙或撞到自己就结束，赚到的都归你。',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', '转向'],
        ['空格', '暂停'],
        ['N', '新的一局'],
      ],
      touch: [
        ['滑动', '转向'],
        ['轻点', '暂停'],
      ],
    },
    sudoku: {
      cards: [
        '每一行、每一列，每个数字都只出现一次。',
        '每一宫也是。',
        '填错三次就结束。这里从来不用靠猜。',
      ],
      mouse: [['点击', '选格子']],
      keys: [
        ['←↑↓→', '移动'],
        ['1 – 9', '填数'],
        ['N', '新的一题'],
      ],
      touch: [['轻点', '选格子，再选数字']],
    },
    pipes: {
      cards: [
        '转动水管，让水流到每一格。',
        '水管不会通到盘面外面，从边缘下手最容易。',
        '转的次数越少，收益越高。',
      ],
      mouse: [['点击', '转动水管']],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '转动'],
        ['N', '新的一盘'],
      ],
      touch: [['轻点', '转动水管']],
    },
    nonogram: {
      cards: [
        '数字依次表示这一行或这一列里，每一段墨有多长。',
        '两段墨之间至少空一格。',
        '画错三次就结束。这里从来不用靠猜。',
      ],
      mouse: [
        ['左键', '画'],
        ['右键', '打叉'],
      ],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '画'],
        ['X', '打叉'],
        ['N', '新的一幅'],
      ],
      touch: [
        ['轻点', '画'],
        ['长按', '打叉'],
      ],
    },
  },
  tip: { close: '知道了' },
  helper: '帮手',
  power: {
    plugHand: '给我的盘面通电',
    plugCrew: '给这些机器人通电',
    hand: (voltage, takes) => `收益 ×${times(voltage)}，占用贪吃蛇 ${takes * 100}% 的电量`,
    crew: (voltage, takes) => `速度 ×${times(voltage)}，占用贪吃蛇 ${takes * 100}% 的电量`,
    surge: (pay) => `超频 ×${times(pay)}`,
    forCharge: '消耗电量',
    left: (seconds) => `还剩 ${duration(seconds)}`,
    length: (seconds) => (seconds < 60 ? `${seconds} 秒` : `${seconds / 60} 分钟`),
    price,
    charge: ' 电量',
  },
  gained: (name, value) => `+${amount(value)} ${name}`,
  chips: {
    pay: (by) => ({
      label: `收益 ×${times(by)}`,
      about: '你自己的盘面能赚多少。升级越多、机器人越多，它就越高。',
    }),
    streak: (wins) => ({
      label: `连胜 ${wins}`,
      about: '每连赢一盘，你的盘面收益加 5%。踩雷则减半。',
    }),
    focus: (seconds) => ({
      label: `专注 ${duration(seconds)}`,
      about: '你休息得很好。这段时间里，你的盘面收益 ×4。',
    }),
    eraser: (erasers) => ({
      label: `橡皮 ×${erasers}`,
      about: '这一盘还能出错这么多次，不算数。',
    }),
    fuse: (fuses) => ({
      label: `防爆盾 ×${fuses}`,
      about: '这一盘踩到的雷会变成旗。',
    }),
    combo: (by) => ({
      label: `连击 ×${times(by)}`,
      about: '有合并就涨，最高 ×3。没有合并则减半。',
    }),
    rescue: (rescues) => ({
      label: `起死回生 ×${rescues}`,
      about: '这一盘走进死局时，小方块会消失，你接着玩。',
    }),
    flawless: (by) => ({
      label: `一步不差 ×${times(by)}`,
      about: '连续完美搬完，收益越来越高，最高 ×3。多走一步就清零。',
    }),
    twist: (name, about) => ({ label: `花样：${name}`, about }),
    easel: {
      label: '画廊订单',
      about: '画完这一幅，它就会永远挂在画廊里。',
    },
    patches: (tiles) => ({
      label: `补丁 ×${tiles}`,
      about: '每一盘允许这么多格没有水。',
    }),
    solved: (boards) => ({
      label: `解开 ${count(boards)} 盘`,
      about: '历来各版里，你亲手完成的盘面。',
    }),
    best: (tile) => ({ label: `最高 ${tile}`, about: '你合出过的最大方块。' }),
    longest: (bites) => ({ label: `最多 ${bites} 口`, about: '你一局里吃过的最多口数。' }),
    brakes: (stops) => ({
      label: `急刹车 ×${stops}`,
      about: '这一局里，蛇还能在撞上之前停住这么多次。',
    }),
    skins: (skins) => ({
      label: `金蝉脱壳 ×${skins}`,
      about: '撞了只丢半条尾巴，不会结束。',
    }),
  },
  away: {
    heading: '你不在的时候',
    about: (seconds, worked) =>
      worked < seconds
        ? `你离开了 ${duration(seconds)}，机器人干了其中的 ${duration(worked)}。`
        : `你离开了 ${duration(seconds)}，机器人一刻也没停。`,
    bought: '替你买了',
    item: (name, times) => (times > 1 ? `${name} ×${times}` : name),
    close: '继续',
  },
  mines: {
    heading: (number) => `扫雷 第\u00a0${number}\u00a0盘`,
    haul: (ore) => `收成：${amount(ore)} 矿石`,
    bank: (ore) => `落袋 ${amount(ore)} 矿石`,
    next: (bonus) => `下一盘收益 ×${times(bonus)}`,
    fresh: '随便挖，第一下一定安全。',
    playing: (left) => (left >= 0 ? `还有 ${left} 颗雷没插旗` : '旗插多了'),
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
      glitter: '没挖开，在闪光',
      flag: '插了旗',
      mine: '雷',
      exploded: '你挖到的雷',
      wrongFlag: '旗插错了',
      open: (near) => (near === 0 ? '空地' : `${near}`),
    },
  },
  twists: {
    mines: { name: '没有边界', about: '左右相通，上下相连，数字也会跨过去数。' },
    merge: { name: '买一送一', about: '每滑一次，冒出两个新方块。' },
    tower: { name: '左邻右舍', about: '圆盘只能搬到相邻的柱子上。' },
    snake: { name: '首尾互换', about: '每吃一口，尾巴就变成头。' },
    sudoku: { name: '对角线', about: '两条对角线上，每个数字也只出现一次。' },
    pipes: { name: '环游世界', about: '水管从左边出去，从右边回来。' },
    nonogram: { name: '线索残缺', about: '有些行和列看不到数字。' },
  },
  copied: '已复制',
  copyFailed: '浏览器不允许复制',
}
