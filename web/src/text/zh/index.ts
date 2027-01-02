import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import type { Effect, Sold, Text } from '../en'
import { amount, count, duration, price, times } from '../format'

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `${what} ×${times(now)} → ×${times(next)}`
const crew: Effect = (now, next) => (now === 0 ? '自己开一盘，替你赚资源' : `${now} → ${next} 个`)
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
  mines: '输掉一盘才会炸掉一半。',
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
    tip: '周围旗数和数字一致时，挖开这个数字就能挖开其余邻格。旗插错了可会炸。',
  },
  minesFlags: {
    name: '自动插旗',
    effect: () => '明摆着的雷，自动插旗',
    tip: '数字周围只剩雷的时候，旗会自己插好。',
  },
  minesChain: {
    name: '连锁',
    effect: () => '连赢几盘，收益最高 ×3',
    tip: '每盘结束后都能把收成落袋。输掉一盘可能血本无归。中途弃盘只断连胜，收成还在。',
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
    tip: '炸开 3 × 3 范围，安全格挖开，雷插旗。新盘第一下只挖开，不耗炸药。',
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
    tip: (at) => `用${at}的按钮悔棋。硅料先留着，这盘接下来合并的收益会优先抵扣。`,
  },
  mergeCombo: {
    name: '连击',
    effect: () => '步步都合并，收益最高 ×3',
    tip: '每次滑动只要有合并，连击就涨。没合并则减半。',
  },
  mergeHammer: {
    name: '锤子',
    effect: (_, next) => `每盘可以砸掉 ${next} 个方块`,
    tip: '拿起锤子，再点方块。砸完会清空悔棋记录。最后一块得留着。',
  },
  mergeSeeds: {
    name: '起点更高',
    effect: (now, next) => `开局的 ${2 ** (now + 1)} 换成 ${2 ** (next + 1)}，智能体也一样`,
    tip: '所有方块刚刚翻了一倍，以后的新方块也更大。',
  },
  mergeRescue: {
    name: '垃圾回收',
    effect: (_, next) => `走进死局还能继续，每盘 ${next} 次`,
    tip: '走不动了？自动清掉一些小方块，悔棋记录也会一起清掉。',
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
    effect: () => '最多能悔最近 100 步',
    tip: '搬完前最多能悔最近 100 步。收回的步数不计，破例用掉的次数也会退回。',
  },
  towerGuide: {
    name: '指路箭头',
    effect: () => '箭头标出最好的下一步',
    tip: '箭头朝上的地方拿起，箭头朝下的地方放下。',
  },
  towerFlawless: {
    name: '一步不差',
    effect: () => '连续完美搬完，收益最高 ×3',
    tip: '步数不超过目标，下座塔的加成就涨，最高 ×3。超出目标才搬完，下次加成重置。',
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
    tip: '放到小盘子上时自动消耗一次。比目标步数还少，能多赚芯片。',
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
    effect: (_, next) => `撞了还能继续，每局 ${next} 次`,
    tip: '尾巴一般会短一半，还被堵着就再缩一点。每一口的收益照旧。',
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
  },
  nights: {
    name: '在线时长',
    effect: (now, next) =>
      now === next ? '已经不限时，升级前后都一样' : `你离开后，智能体能干 ${now} → ${next} 小时`,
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
    tip: '小数字是候选项。切到「划掉」，点一下数字就能划掉，再点一次就能恢复。',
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
    tip: '右键或长按会朝选定方向的反方向转。快捷键始终向左转。',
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
    tip: '每个补丁允许多一格不通水。剩余格数已经扣掉了这部分。',
  },
  pipesRubber: {
    name: '转接头',
    effect: (_, next) => `哪里都能接，每盘 ${next} 个`,
    tip: '选好转接头，再点一格。它四面都能进水。',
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
    tip: '选滚筒，再点行或列的提示数字，就能画完这一行或列。点格子会滚完所在行。',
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
    tip: '连锁中撞上别的箭头时，会先消耗一次机会，保住连锁。',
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
    tip: '只要连锁没断，前几步刚腾出路的箭头也能接上。',
  },
  arrowsForce: {
    name: '强制放行',
    effect: (_, next) => `挡着也能走，每盘 ${next} 次`,
    tip: '用它强行送走受阻的箭头，连锁就能继续。路本来就通的话不扣次数，按普通规则算连锁。',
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
      `用${at}的按钮补全空格。已选的游戏只要符合线索就会保留。要是有矛盾，或者已经填满，就会重新选一组。`,
  },
  passwordSizes: {
    name: '更强的密码',
    effect: levels(
      '3 格，从 6 个游戏里选',
      '4 格，从 6 个游戏里选',
      '4 格，从 8 个游戏里选',
      '5 格，从 8 个游戏里选',
    ),
    tip: '更难猜，奖励也更丰厚。已经选过游戏或试过密码了？那就从下一把锁开始升级。',
  },
  passwordSticky: {
    name: '便利贴',
    effect: () => '每个密码都先告诉你一个游戏',
    tip: '果然又贴在键盘底下。纸条上的游戏已经放对了位置。如果这把锁已经开始猜了，下一把才会有纸条。',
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
    tip: '你去玩别的游戏，它也会接着下。你落子或悔棋后，它会留一分钟给你想下一步。关掉页面，这一分钟也照算。',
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
