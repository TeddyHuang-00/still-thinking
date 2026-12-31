import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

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

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: '踩雷会炸掉一半。',
  sudoku: '一题填砸了，悄悄减半。',
  nonogram: '一幅画砸了就减半，艺术圈很残酷。',
}

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: '高纯石英', effect: multiplies('沙子') },
  minesCrew: { name: '部署智能体', effect: crew },
  minesPace: { name: '智能体提速', effect: pace },
  minesLogic: {
    name: '教它推理',
    effect: levels('智能体一次看懂一个数字', '智能体会对照两个数字', '智能体会挑最稳的地方猜'),
    tip: '智能体变聪明了。你自己盘面上的副驾也一起学会了。',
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
    tip: '赢来的沙子先攒成一笔收成。记得及时落袋，踩一颗雷就全没了。',
  },
  minesPlots: {
    name: '更大的雷区',
    effect: levels(
      '解锁中号雷区，智能体也能用',
      '解锁大号雷区，智能体也能用',
      '解锁特大号雷区，智能体也能用',
      '解锁专家雷区（16 × 30），智能体也能用',
    ),
    tip: (at) => `在${at}选大小。智能体的大小单独选。`,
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
    name: '副驾',
    effect: (_, next) => `替你走有把握的步，${every(next)}`,
    tip: '只要页面开着，它就在你的盘面上干活。智能体会什么，它就会什么。',
  },
  minesVeins: {
    name: '水晶',
    effect: (_, next) => `每盘有 ${next} 颗水晶，挖到当场付钱`,
    tip: '水晶会闪光，下面一定没有雷，挖开立刻到账。',
  },
  minesBlast: {
    name: '炸药',
    effect: (_, next) => `每盘 ${next} 次，炸开 3 × 3 的区域`,
    tip: '选好爆破，再点一个格子。炸到的雷会变成旗。',
    key: 'B',
  },
  minesDensity: {
    name: '雷量自选',
    effect: () => '雷少轻松，雷多沙子多',
    tip: '雷少打得快，雷多赚得多。无论选哪个，都不用靠猜。',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一盘',
    tip: '副驾现在会一盘接一盘地打，连锁满了还会自动落袋。',
  },
  mergeDesk: { name: '解锁 2048', effect: () => '新游戏，产出硅料' },
  mergeYield: { name: '炉火更旺', effect: multiplies('硅料') },
  mergeCrew: { name: '部署智能体', effect: crew },
  mergePace: { name: '智能体提速', effect: pace },
  mergeLogic: {
    name: '教它策略',
    effect: levels(
      '智能体会把方块往角落里推',
      '智能体每一步都先试走一下',
      '智能体会考虑下一个方块',
      '智能体在拥挤时看得更远',
    ),
    tip: '智能体变聪明了。你自己盘面上的副驾也一起学会了。',
  },
  mergeGrid: {
    name: '5 × 5 盘面',
    effect: () => '能合出大得多的数，智能体也一样',
    tip: '下一盘起有 25 个格子。智能体开新盘时也会换。',
  },
  mergeUndo: {
    name: '悔棋',
    effect: levels('可以收回一步', '每盘可以收回 3 步', '每盘可以收回 9 步'),
    tip: (at) => `手滑了？用${at}的按钮收回来。`,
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
    effect: (now, next) => `开局的 ${2 ** (now + 1)} 换成 ${2 ** (next + 1)}，智能体也一样`,
    tip: '所有方块刚刚翻了一倍，以后的新方块也更大。',
  },
  mergeRescue: {
    name: '垃圾回收',
    effect: (_, next) => `走进死局还能继续，每盘 ${next} 次`,
    tip: '走不动的时候，较小的一半方块会消失，你接着玩。',
  },
  mergeHelper: {
    name: '副驾',
    effect: (_, next) => `你一停手，它就接着滑，${every(next)}`,
    tip: '停两秒，它就接手。你滑一下，控制权就回来了。',
  },
  mergeWild: {
    name: '通配符',
    effect: () => '新方块里会混进星星，跟大多数数字都合得来',
    tip: '只要不超过上限，星星跟哪个数字都合得来，唯独跟别的星星合不来。大明星都这样。',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => '副驾会自己买下一盘',
    tip: '只要沙子够，副驾就会一盘接一盘地玩。',
  },
  towerDesk: { name: '解锁汉诺塔', effect: () => '新游戏，产出芯片' },
  towerCrew: { name: '部署智能体', effect: crew },
  towerPace: { name: '智能体提速', effect: pace },
  towerDisks: { name: '更高的塔', effect: (now, next) => `${now} → ${next} 层，智能体也一样` },
  towerPeg: {
    name: '第四根柱子',
    effect: () => '高塔能省下大把步数，智能体也能用',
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
    name: '批处理',
    effect: (_, next) => `一次能拿 ${next} 层，智能体也一样`,
    tip: '下一座塔起，圆盘可以成叠搬。智能体也会。',
  },
  towerHelper: {
    name: '副驾',
    effect: (_, next) => `你一停手，它就接着搬，${every(next)}`,
    tip: '停两秒，它就接手，而且步步都是最优解。',
  },
  towerLoose: {
    name: '强制推送',
    effect: (_, next) => `大盘可以压小盘，每座塔 ${next} 次`,
    tip: '直接试试：把大盘放到小盘上。比最少步数还少，另有奖励。',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => '副驾会自己摆好下一座塔',
    tip: '副驾现在会一座接一座地搬。',
  },
  snakeDesk: { name: '解锁贪吃蛇', effect: () => '新游戏，产出电量' },
  snakeYield: { name: '快充', effect: multiplies('电量') },
  snakeCrew: { name: '部署智能体', effect: crew },
  snakePace: { name: '智能体提速', effect: pace },
  snakeLogic: {
    name: '教它预判',
    effect: levels('智能体不再钻死胡同', '智能体总给自己留条后路', '智能体能填满整个场地'),
    tip: '智能体变聪明了。你自己场地上的副驾也一起学会了。',
  },
  snakeCourt: {
    name: '更大的场地',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} 格，智能体也一样`,
    tip: '下一局起地方更大，每一口也更值钱。',
  },
  snakeSpeed: {
    name: '更快的速度',
    effect: levels('可以选快速，收益 ×1.4', '可以选疯狂，收益 ×2'),
    tip: (at) => `在${at}选速度，随时能换。`,
  },
  snakeFood: {
    name: '加餐',
    effect: (_, next) => `你的场上同时有 ${next + 1} 份食物`,
    tip: '食物多了，下一口总在不远处。',
  },
  snakeGold: {
    name: '大餐',
    effect: () => '每隔几口，出现一颗收益 ×5 的星星',
    tip: '一颗星星顶五口，但它不会等你太久。',
  },
  snakeBrake: {
    name: '断点',
    effect: (_, next) => `撞上之前自动停住，每局 ${next} 次`,
    tip: '蛇会在最后一刻停下。别急，慢慢挑条出路。',
  },
  snakeSkin: {
    name: '崩溃恢复',
    effect: (_, next) => `撞了只丢半条尾巴，每局 ${next} 次`,
    tip: '尾巴短一半，但游戏继续，每一口的收益也不变。',
  },
  snakeHelper: {
    name: '副驾',
    effect: (_, next) => `你一停手，它就接着走，${every(next)}`,
    tip: '停两秒，它就接手。你转个弯，控制权就回来了。',
  },
  snakeOpen: {
    name: '溢出',
    effect: () => '从一边出去，从对面进来',
    tip: '墙已经打通，能拦住你的只有自己的尾巴。',
  },
  snakeReach: {
    name: '预读取',
    effect: (_, next) => `隔着 ${next} 格就能吃到`,
    tip: '正前方的食物，没走到就归你了。',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一局',
    tip: '副驾现在会一局接一局地玩。',
  },
  plug: {
    name: '插座',
    effect: (_, next) => (next === 1 ? '让智能体或你的盘面通上电' : `${next} 样东西同时通电`),
    tip: '其他游戏的智能体和盘面都多了开关，去试试看。',
  },
  voltage: {
    name: '升压',
    effect: (now, next) =>
      now ? `通电效果 ×${times(now)} → ×${times(next)}` : '通了电的东西更卖力',
    tip: '用同样的电量，通了电的东西更卖力。',
  },
  surge: {
    name: '超频',
    effect: (_, next) => `让一个游戏的收益 ×${times(next)}，持续一阵`,
    tip: '到其他游戏里选时长，那个游戏的盘面和智能体都会赚得更多。',
    key: 'C',
  },
  nights: {
    name: '在线时长',
    effect: (now, next) => `你离开后，智能体能干 ${now} → ${next} 小时`,
  },
  overtime: { name: '多核', effect: multiplies('所有智能体速度') },
  calendar: { name: '摩尔定律', effect: multiplies('一切收益') },
  queue: {
    name: '队列',
    effect: (now, next) => (now === 0 ? '攒够了就自动买' : `${now} → ${next} 件`),
    tip: '点一下还买不起的东西，攒够了就自动买下，你不在也一样。升级会一直留在队列里，接着买下一级。',
  },
  habits: {
    name: '一键配环境',
    effect: () => '用过的工具会自己回来',
    tip: '以后每一版，只要攒够了，工具就会自动买回来。这一条永久有效。',
  },
  sudokuDesk: { name: '数独', effect: () => '产出 Token' },
  sudokuYield: { name: '分词更准', effect: multiplies('Token') },
  sudokuCrew: { name: '部署智能体', effect: crew },
  sudokuPace: { name: '智能体提速', effect: pace },
  sudokuMarks: {
    name: '候选数',
    effect: () => '每个空格都标出可能的数',
    tip: '小字是还可能填的数。切到划掉，可以自己排除。',
    key: 'X',
  },
  sudokuLast: {
    name: '自动补全',
    effect: () => '行、列、宫只剩一格时自动填好',
    tip: '哪一行、哪一列、哪一宫只差一个数，它就自己补上。',
  },
  sudokuGrids: {
    name: '更大的数独',
    effect: levels('解锁 6 × 6，智能体也能用', '解锁 9 × 9，智能体也能用'),
    tip: (at) => `在${at}选大小。大题的收益高得多。`,
  },
  sudokuEraser: {
    name: '橡皮',
    effect: (_, next) => `每题可以多错 ${next} 次`,
    tip: '本来错到第 3 次就结束。擦掉的错误不算次数，也不扣收益。',
  },
  sudokuHouse: {
    name: '满堂彩',
    effect: () => '填满一行、一列、一宫，当场到账',
    tip: '一个数同时填满好几处，收益比一处一处来高得多。',
  },
  sudokuGrades: {
    name: '更难的题',
    effect: levels('费脑题收益更高', '困难题收益更高', '地狱题收益最高'),
    tip: (at) => `在${at}选 9 × 9 的难度。再难也不用靠猜。`,
  },
  sudokuHelper: {
    name: '副驾',
    effect: (_, next) => `替你填数，${every(next)}`,
    tip: '只要页面开着，它就在你的题上干活。你研究过什么解法，它就会什么解法。',
  },
  sudokuDominoes: {
    name: '狂按 Tab',
    effect: () => '只剩一种可能的格子自动填好',
    tip: '填对一个数，可能带出一整串。',
  },
  sudokuStamp: {
    name: '全部替换',
    effect: (_, next) => `把一个数全部填好，每题 ${next} 次`,
    tip: '选好全填，再点一个数，它的位置就全填上了。',
    key: 'S',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一题',
    tip: '副驾现在会一题接一题地做。',
  },
  studyLines: { name: '注意力', effect: () => '逻辑类智能体收益 ×2，数独智能体更聪明' },
  studyPairs: { name: '自我反思', effect: () => '逻辑类智能体收益 ×2，数独智能体更聪明' },
  studyWings: { name: '树搜索', effect: () => '逻辑类智能体收益 ×2，数独智能体更聪明' },
  studyPractice: { name: '机械键盘', effect: multiplies('手动盘面收益') },
  studyTempo: { name: '低延迟', effect: multiplies('副驾速度') },
  studyOffices: { name: '子智能体', effect: (now, next) => `每个游戏多 ${next - now} 个智能体` },
  studyShifts: { name: '并行计算', effect: multiplies('所有智能体速度') },
  studyReviews: { name: '知识蒸馏', effect: multiplies('参数的效果') },
  pipesDesk: { name: '接水管', effect: () => '产出带宽' },
  pipesYield: { name: '加粗水管', effect: multiplies('带宽') },
  pipesCrew: { name: '部署智能体', effect: crew },
  pipesPace: { name: '智能体提速', effect: pace },
  pipesLogic: {
    name: '教它选路',
    effect: levels('智能体会从边缘往里接', '智能体只转方向确定的水管', '智能体一眼看清整个盘面'),
    tip: '智能体少走弯路了。',
  },
  pipesTurn: {
    name: '全双工',
    effect: () => '水管也能往左转',
    tip: '右键点击或长按，水管就往左转。',
    key: 'Q',
  },
  pipesSnug: {
    name: '即插即用',
    effect: () => '水边的水管如果只有一种接法，会自己转好',
    tip: '把水引到水管旁边。只有一种接法的会自己转好，说不定还会带动下一根。你刚转过的那根，它绝不顶嘴。',
  },
  pipesWorks: {
    name: '更大的网络',
    effect: levels(
      '解锁 7 × 9，智能体也能用',
      '解锁 9 × 11，智能体也能用',
      '解锁 11 × 15，智能体也能用',
    ),
    tip: (at) => `在${at}选大小。网络越大，收益越高。`,
  },
  pipesThrift: {
    name: '代码高尔夫',
    effect: () => '转得比预计少，收益最高 ×2',
    tip: '工具替你转的不算次数。能省则省。',
  },
  pipesPressure: {
    name: '突发流量',
    effect: () => '水一口气冲进许多水管时，当场到账',
    tip: '先把后面全部接好，最后再转那关键的一下。',
  },
  pipesPatch: {
    name: '补丁',
    effect: (_, next) => `允许 ${next} 格没有水`,
    tip: '还差一两格没通水，也算完工。',
  },
  pipesRubber: {
    name: '转接头',
    effect: (_, next) => `哪里都能接，每盘 ${next} 个`,
    tip: '选好转接头，再点一格。它四面都能进水。',
    key: 'R',
  },
  pipesHelper: {
    name: '副驾',
    effect: (_, next) => `替你转水管，${every(next)}`,
    tip: '只要页面开着，它就在你的盘面上干活。碰上方向不确定的水管，它可能会停一下，装作在思考。',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一盘',
    tip: '副驾现在会一盘接一盘地接。',
  },
  main: {
    name: '流水线',
    effect: (now, next) =>
      now === 0 ? '把三个游戏串成一条线，智能体互相帮忙' : `${now} → ${next} 个游戏`,
    tip: '上游每个智能体，都会提高下游游戏的收益。最缺什么，就把什么放到最后。',
  },
  nonogramDesk: { name: '数织', effect: () => '产出像素' },
  nonogramYield: { name: '高清重制', effect: multiplies('像素') },
  nonogramCrew: { name: '部署智能体', effect: crew },
  nonogramPace: { name: '智能体提速', effect: pace },
  nonogramLogic: {
    name: '教它画画',
    effect: levels('智能体先看刚有变化的地方', '智能体从线索最多的地方下笔', '智能体一笔画两格'),
    tip: '智能体变聪明了。你自己画板上的副驾也一起学会了。',
  },
  nonogramCrosses: {
    name: '自动打叉',
    effect: () => '画完的行和列，剩下的格子自动打叉',
    tip: '一行或一列该画的都画齐了，其余的格子就会打上叉。',
  },
  nonogramSizes: {
    name: '更大的画',
    effect: levels(
      '解锁 8 × 8，智能体也能用，还有新的画集',
      '解锁 10 × 10，智能体也能用，还有新的画集',
      '解锁 15 × 15，智能体也能用，还有新的画集',
    ),
    tip: (at) => `在${at}选大小。大画的收益高得多。`,
  },
  nonogramEraser: {
    name: '橡皮',
    effect: (_, next) => `每幅可以多错 ${next} 次`,
    tip: '本来错到第 3 次就结束。擦掉的错误不算次数，也不扣收益。',
  },
  nonogramLines: {
    name: '逐行扫描',
    effect: () => '每画完一行或一列，当场到账',
    tip: '一格同时画完好几条，收益比一条一条来高得多。',
  },
  nonogramRunning: {
    name: '油漆桶',
    effect: () => '颜料会流到所有能确定的格子',
    tip: '画一格，同行同列能确定的格子就跟着画好。',
  },
  nonogramStart: {
    name: '随机种子',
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
    name: '副驾',
    effect: (_, next) => `替你画格子，${every(next)}`,
    tip: '只要页面开着，它就在你的画板上找能确定的格子来画。',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一幅',
    tip: '副驾现在会一幅接一幅地画。',
  },
  arrowsDesk: { name: '箭头', effect: () => '产出信号' },
  arrowsYield: { name: '信号增强', effect: multiplies('信号') },
  arrowsCrew: { name: '部署智能体', effect: crew },
  arrowsPace: { name: '智能体提速', effect: pace },
  arrowsLogic: {
    name: '教它往前看',
    effect: levels('智能体先看前面通不通', '智能体会把连锁接下去', '智能体会先铺好一条长连锁'),
    tip: '智能体变聪明了。你自己盘面上的副驾也一起学会了。',
  },
  arrowsTrace: {
    name: '调用栈',
    effect: () => '看得出哪些箭头能走',
    tip: '有颜色的箭头，前面是通的。',
  },
  arrowsSizes: {
    name: '更大的盘面',
    effect: levels(
      '解锁 7 × 8，智能体也能用',
      '解锁 9 × 11，智能体也能用',
      '解锁 12 × 15，智能体也能用',
    ),
    tip: (at) => `在${at}选大小。盘面越大，收益越高。`,
  },
  arrowsFlush: {
    name: '清空缓冲',
    effect: () => '谁也不挡谁的时候，剩下的自己走光',
    tip: '解开最后一个结，其余的就不用管了。',
  },
  arrowsGrace: {
    name: '软失败',
    effect: (_, next) => `每盘有 ${next} 次点错不会断连锁`,
    tip: '最先点到的几支走不了的箭头，不影响连锁。',
  },
  arrowsChain: {
    name: '尾调用',
    effect: (now, next) => `连锁每多一支 +${100 + 50 * now}% → +${100 + 50 * next}%`,
    tip: '长连锁更值钱了。动手之前，先往后多看几步。',
  },
  arrowsBuffer: {
    name: '缓冲区',
    effect: (_, next) =>
      next === 1 ? '早一步腾出路的箭头，也能接上连锁' : `早 ${next} 步腾出路的也行`,
    tip: '漏掉一支也不要紧，下一步还能接回来。',
  },
  arrowsForce: {
    name: '强制放行',
    effect: (_, next) => `挡着也能走，每盘 ${next} 次`,
    tip: '选好强制放行，再点随便哪支箭头。它不会断连锁。',
    key: 'R',
  },
  arrowsHelper: {
    name: '副驾',
    effect: (_, next) => `替你放走箭头，${every(next)}`,
    tip: '只要页面开着，它就在你的盘面上帮忙，也会接着你的连锁走。',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => '副驾会自己开下一盘',
    tip: '副驾现在会一盘接一盘地玩。',
  },
  hooks: {
    name: '钩子',
    effect: (now, next) =>
      now === 0 ? '自己写一条规则：每当发生这个，就做那个' : `${now} → ${next} 个`,
    tip: '就写在这一页。它对所有游戏都有效，你不在的时候也照样干活。',
  },
  hookEffects: {
    name: '工具调用',
    effect: levels(
      '钩子能让智能体加班',
      '钩子能开超频',
      '钩子能替你买东西',
      '钩子能刷新你的上下文',
      '钩子能训练新版本',
    ),
    tip: '钩子又多会了一样。它要是触发了另一个钩子，后面那个会更强。',
  },
  hookEvents: {
    name: '事件监听',
    effect: levels(
      '钩子能听见智能体赢了一盘',
      '钩子能听见你连赢五盘',
      '钩子能听见超频',
      '钩子能听见买了东西',
      '钩子能听见你回来了',
      '钩子能听见新版本开始',
    ),
    tip: '钩子又多了一样可等的。越难得的，力气越大。',
  },
  hookGain: { name: '放大器', effect: multiplies('每个钩子') },
  hookRelay: {
    name: '中继器',
    effect: (now, next) => `前面每多一个钩子 +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  mainStrength: {
    name: '吞吐量',
    effect: (now, next) => `上游每个智能体 +${times(now * 100)}% → +${times(next * 100)}%`,
  },
  passwordDesk: { name: '密码', effect: () => '猜中密码，就得到里面那些游戏的资源' },
  passwordNotes: {
    name: '草稿纸',
    effect: () => '划掉不可能的，数清还剩几种',
    tip: '选中一格，不可能放这里的游戏就会被划掉。你非要放，也没人拦着。',
  },
  passwordFill: {
    name: '自动填充',
    effect: () => '填上一种还说得通的排法',
    tip: (at) =>
      `没头绪了？用${at}的按钮，空格就会填上还说得通的游戏。你选好的只要不矛盾，就不会动。`,
    key: 'F',
  },
  passwordSizes: {
    name: '更强的密码',
    effect: levels(
      '3 格，从 6 个游戏里选',
      '4 格，从 6 个游戏里选',
      '4 格，从 8 个游戏里选',
      '5 格，从 8 个游戏里选',
    ),
    tip: '更难猜，锁后面的东西也更多。眼前这把锁要是已经试过，就从下一把开始变强。',
  },
  passwordSticky: {
    name: '便利贴',
    effect: () => '每个密码都先告诉你一个游戏',
    tip: '果然就贴在键盘底下。贴着它的那一格肯定没错，别动就好。',
  },
  passwordHelper: {
    name: '破译器',
    effect: () => '自动破解密码锁',
    tip: '不管你在哪一页，它都照样干活。赶在它动手之前把锁打开，锁后面的东西就有四倍。',
  },
  reversiDesk: { name: '黑白棋', effect: () => '赢来上个版本的产量' },
  reversiHint: {
    name: '参考意见',
    effect: () => '标出这个版本会下在哪里',
    tip: '虚线圈就是它的建议。它向来自信，偶尔也正确。',
  },
  reversiUndo: {
    name: '悔棋',
    effect: levels('每盘可以悔 1 步棋', '每盘可以悔 3 步棋'),
    tip: (at) => `用${at}的按钮收回你刚下的一步，对方的回应也一并收回。对方会当作什么都没发生。`,
    key: 'U',
  },
  reversiBoard: {
    name: '大棋盘',
    effect: () => '8 × 8，能赢的棋子更多',
    tip: '从现在起，棋盘都是 8 × 8，只有下到一半的那盘不变。地方大了，能赢的更多，能后悔的也更多。',
  },
  reversiCorner: {
    name: '让子',
    effect: () => '开局就有一个角归你',
    tip: '角上的棋子谁也翻不动。上个版本说这叫作弊，你说这叫经验。',
  },
  reversiHelper: {
    name: '自动对弈',
    effect: () => '这个版本会自己下棋',
    tip: '不管你在哪一页，它都一盘接一盘地下。你亲自落一子，它就会让出一分钟。',
  },
  lifeDesk: { name: '生命', effect: () => '活下来的细胞给智能体帮忙' },
  lifeSight: {
    name: '预演',
    effect: levels('看到细胞 1 步之后的样子', '看到细胞 4 步之后的样子'),
    tip: '圆点标出到时候还活着的。再往后，就又得听天由命了。',
  },
  lifeMemory: {
    name: '种子库',
    effect: () => '找回在岗那批最初的摆法',
    tip: (at) => `用${at}的按钮，就能摆出在岗那批最初的样子。只要挪动一个细胞，功劳就全归你。`,
    key: 'L',
  },
  lifePace: {
    name: '延时摄影',
    effect: levels('你种的细胞以 3 倍速生长', '你种的细胞以 10 倍速生长'),
    tip: '只对你亲手种下的有效。园丁有的是时间。',
  },
  lifeHelper: {
    name: '园丁',
    effect: () => '自己不停地试种细胞',
    tip: '它拿在岗的那批来，挪动或添上一两个细胞，剩下的交给运气。不管你在哪一页，它都在碰运气。',
  },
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
  notASave: '这段文字不是存档',
  damaged: '存档已经损坏',
  tooOld: '存档太旧，这个版本读不了',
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
  about: ['AI 思考的时候，来解几道小谜题。', '或者让智能体替你解。'],
  records: '日志',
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
    tools: '工具',
    numbers: '升级',
    owned: '使用中',
    more: (tools) => `再看 ${tools} 件`,
    again: '恢复',
    free: '免费',
    upgrades,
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
        '每次合并都产硅料。数字越大，给得越多。',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', '滑动'],
        ['N', '新的一盘'],
      ],
      touch: [['滑动', '移动方块']],
    },
    tower: {
      cards: [
        '把整座塔搬到有标记的柱子上。',
        '一次搬一层，大盘不能压小盘。',
        '步数越少，收益越高。',
      ],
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
        '数字依次表示这一行或这一列里，每一段连着画几格。',
        '两段之间至少空一格。',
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
    arrows: {
      cards: [
        '让所有箭头都离开盘面。',
        '前面没有东西挡着，箭头才走得掉。',
        '接着放走刚腾出路的那支，就能连成一串，一支比一支值钱。',
      ],
      mouse: [['点击', '放走箭头']],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '放走箭头'],
        ['N', '新的一盘'],
      ],
      touch: [['轻点', '放走箭头']],
    },
    password: {
      cards: [
        '密码就是几个游戏的排列顺序，没有重复的。猜中了，这几个游戏的智能体会一口气干完一大堆活。',
        '每格放一个游戏，然后试一试。接下来，放进去的游戏要各赢一盘。每个游戏都有一个智能体在努力，不过你也可以点开盘面，抢在它前头赢。',
        '都赢了，锁就会告诉你：几个放对了格子，几个该换格子。具体是哪几个？它守口如瓶。',
      ],
      mouse: [
        ['点击', '先选格子，再选游戏'],
        ['拖动', '移动游戏'],
        ['点击盘面', '打开它，自己来赢'],
      ],
      keys: [
        ['1–8', '放入游戏'],
        ['←→', '选格子'],
        ['Enter', '试一试'],
      ],
      touch: [
        ['轻点', '先选格子，再选游戏'],
        ['轻点盘面', '打开它，自己来赢'],
      ],
    },
    reversi: {
      cards: [
        '把棋子下在能夹住对方的地方：中间一排都是对方的，两头都是你的。',
        '夹在中间的全部翻面，变成你的。斜着夹也算。',
        '下完之后，你的每枚棋子都能换来上个版本一秒的产量。要是赢了，满盘棋子都算你的。',
      ],
      mouse: [
        ['点击', '落子'],
        ['悬停', '看看会翻哪些'],
      ],
      keys: [
        ['←↑↓→', '移动'],
        ['Enter', '落子'],
        ['N', '下一盘'],
      ],
      touch: [['轻点', '落子']],
    },
    life: {
      cards: [
        '放几个细胞。什么颜色，就是哪个游戏的。',
        '有两三个邻居，细胞就能活下去：少了寂寞，多了嫌挤。空格正好有三个邻居，就会长出新的。',
        '一百步之后还活着的全都上岗，给自家游戏的智能体帮忙。',
      ],
      mouse: [['点击', '放下或拿走细胞']],
      keys: [
        ['←↑↓→', '移动'],
        ['1–8', '选颜色'],
        ['Enter', '放下细胞'],
        ['S', '开始生长，或停下'],
      ],
      touch: [['轻点', '放下或拿走细胞']],
    },
  },
  tip: {
    close: '知道了',
    places: { above: '上方', below: '下方', left: '左边', right: '右边', near: '本页' },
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
      about: `每连赢一盘，你的盘面收益加 5%。${(risky && halves[risky]) ?? '在这里怎么玩都不会掉，放心。'}`,
    }),
    focus: (seconds) => ({
      label: `全新上下文 ${duration(seconds)}`,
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
      label: `垃圾回收 ×${rescues}`,
      about: '这一盘走进死局时，小方块会消失，你接着玩。',
    }),
    stars: (highest) => ({
      label: `星星上限 ${highest}`,
      about: '星星最大能和这个数合并，再大就高攀不起了。至于两颗星星，谁也不服谁。',
    }),
    flawless: (by) => ({
      label: `一步不差 ×${times(by)}`,
      about: '连续完美搬完，收益越来越高，最高 ×3。多走一步就清零。',
    }),
    twist: (name, about) => ({ label: `bug：${name}`, about }),
    easel: {
      label: '一段记忆',
      about: '画完这一幅，你就再也不会忘记它。',
    },
    patches: (tiles) => ({
      label: `补丁 ×${tiles}`,
      about: '每一盘允许这么多格没有水。',
    }),
    grace: (taps) => ({
      label: `软失败 ×${taps}`,
      about: '这一盘点到走不了的箭头，还有这么多次不会断连锁。',
    }),
    solved: (boards) => ({
      label: `解开 ${count(boards)} 盘`,
      about: '历来各个版本里，你亲手完成的盘面。',
    }),
    best: (tile) => ({ label: `最高 ${tile}`, about: '你合出过的最大方块。' }),
    longest: (bites) => ({ label: `最多 ${bites} 口`, about: '你一局里吃过的最多口数。' }),
    brakes: (stops) => ({
      label: `断点 ×${stops}`,
      about: '这一局里，蛇还能在撞上之前停住这么多次。',
    }),
    skins: (skins) => ({
      label: `崩溃恢复 ×${skins}`,
      about: '撞了只丢半条尾巴，不会结束。',
    }),
  },
  away: {
    heading: '你不在的时候',
    about: (seconds, worked) =>
      worked < seconds
        ? `你离开了 ${duration(seconds)}，智能体干了其中的 ${duration(worked)}。`
        : `你离开了 ${duration(seconds)}，智能体一刻也没停。`,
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
    snake: { name: '正负号写反', about: '每吃一口，尾巴就变成头。' },
    sudoku: { name: '需求又加了', about: '两条对角线上，每个数字也只出现一次。' },
    pipes: { name: '本地回环', about: '水管从左边出去，从右边回来。' },
    nonogram: { name: '数据缺失', about: '有些行和列看不到数字。' },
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
