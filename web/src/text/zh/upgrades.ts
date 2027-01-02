import type { Effect, Upgrades } from '../en'
import { times } from '../format'
import { multiplies } from '.'

const crew: Effect = (now, next) => (now === 0 ? '自己开一盘，替你赚资源' : `${now} → ${next} 个`)
const pace: Effect = (now, next) => `每秒 ${times(now)} → ${times(next)} 步`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const every = (moves: number) =>
  moves < 1 ? `每 ${times(1 / moves)} 秒一步` : `每秒 ${times(moves)} 步`

const upgrades: Upgrades = {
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

export default upgrades
