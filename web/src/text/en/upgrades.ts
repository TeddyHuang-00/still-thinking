import { times } from '../format'
import { multiplies, type Effect, type Upgrades } from '.'

const crew: Effect = (now, next) =>
  now === 0 ? 'Plays on a separate board for you' : `${now} → ${next} agents`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} moves a second`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const repeats = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`)
const every = (moves: number) =>
  moves < 1 ? `one every ${times(1 / moves)} s` : `${times(moves)} a second`

const upgrades: Upgrades = {
  minesYield: { name: 'Purer quartz', effect: multiplies('sand') },
  minesCrew: { name: 'Deploy an agent', effect: crew },
  minesPace: { name: 'Faster agents', effect: pace },
  minesLogic: {
    name: 'Teach logic',
    effect: levels(
      'Agents read one number at a time',
      'Agents compare two numbers',
      'Agents guess where it is safest',
    ),
    tip: 'Your agents just got smarter. Your copilot learns the same.',
  },
  minesChord: {
    name: 'Quick dig',
    effect: () => 'Dig all around a number at once',
    tip: 'Dig a number once the flags around it match. A misplaced flag can get you blown up.',
  },
  minesFlags: {
    name: 'Auto-flag',
    effect: () => 'Obvious mines get their flag for free',
    tip: 'When only mines are left around a number, they are flagged for you.',
  },
  minesChain: {
    name: 'Winning chain',
    effect: () => 'Wins in a row pay up to ×3',
    tip: 'Bank your haul between boards. Lose and the haul is at risk. Quit a board and only the chain breaks.',
  },
  minesPlots: {
    name: 'Larger boards',
    effect: levels(
      'Medium boards, for you and your agents',
      'Large boards, for you and your agents',
      'Huge boards, for you and your agents',
      'Expert boards (16 by 30), for you and your agents',
    ),
    tip: (at) => `Pick the size ${at}. Your agents have a choice of their own.`,
  },
  minesFuse: {
    name: 'Spare fuse',
    effect: (_, next) => `Survive ${next === 1 ? 'a mine' : `${next} mines`} on every board`,
    tip: 'Hit a mine and it turns into a flag instead. Works again on each new board.',
  },
  minesOpening: {
    name: 'Head start',
    effect: (_, next) => `Boards begin with ${next === 1 ? 'an open area' : `${next} open areas`}`,
    tip: 'Every new board now starts partly open.',
  },
  minesSweep: {
    name: 'Auto-dig',
    effect: () => 'Obvious safe squares open by themselves',
    tip: 'Whatever one number proves now happens alone. The tricky spots are yours.',
  },
  minesHelper: {
    name: 'Copilot',
    effect: (_, next) => `Makes sure moves for you, ${every(next)}`,
    tip: 'It plays your board while this page is open, and knows what your agents know.',
  },
  minesVeins: {
    name: 'Crystals',
    effect: (_, next) =>
      `Earn sand instantly from ${next === 1 ? 'one crystal' : `${next} crystals`} per board`,
    tip: 'Crystals glitter. They are safe, and pay as soon as you dig them.',
  },
  minesBlast: {
    name: 'Dynamite',
    effect: (_, next) => `Blast 3 × 3 squares, ${repeats(next)} a board`,
    tip: 'Blast a 3 × 3 patch to dig safe squares and flag mines. On a fresh board you just dig for free.',
  },
  minesDensity: {
    name: 'Pick your mines',
    effect: () => 'Choose few, or many for more sand',
    tip: 'Few mines make quick boards, many pay more. You still never have to guess.',
  },
  minesNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next board',
    tip: 'Your copilot now goes from board to board, and banks a full chain.',
  },
  mergeDesk: {
    name: 'Open 2048',
    effect: () => 'A new game, which pays silicon',
  },
  mergeYield: { name: 'Hotter furnace', effect: multiplies('silicon') },
  mergeCrew: { name: 'Deploy an agent', effect: crew },
  mergePace: { name: 'Faster agents', effect: pace },
  mergeLogic: {
    name: 'Teach strategy',
    effect: levels(
      'Agents push tiles into a corner',
      'Agents try each move first',
      'Agents plan for the next tile',
      'Agents look further when it’s crowded',
    ),
    tip: 'Your agents just got smarter. Your copilot learns the same.',
  },
  mergeGrid: {
    name: '5 × 5 board',
    effect: () => 'Far higher tiles, for you and your agents',
    tip: 'Your next board has 25 cells. Agents switch too, as they start new boards.',
  },
  mergeUndo: {
    name: 'Undo',
    effect: levels('Take back a slide', 'Take back 3 slides a board', 'Take back 9 slides a board'),
    tip: (at) =>
      `Take back a slide with the button ${at}. You keep the silicon. Your next merges here pay it back.`,
  },
  mergeCombo: {
    name: 'Combo',
    effect: () => 'Merge on every slide for up to ×3',
    tip: 'Each slide that merges raises the combo. One that doesn’t halves it.',
  },
  mergeHammer: {
    name: 'Hammer',
    effect: (_, next) => `Smash ${next === 1 ? 'a tile' : `${next} tiles`} on every board`,
    tip: 'Pick the hammer, then a tile. Smashing clears your undo history. The last tile stays.',
  },
  mergeSeeds: {
    name: 'Bigger tiles',
    effect: (now, next) =>
      `You and your agents start with ${2 ** (next + 1)}s instead of ${2 ** (now + 1)}s`,
    tip: 'Every tile just doubled, and new ones start higher from now on.',
  },
  mergeRescue: {
    name: 'Garbage collection',
    effect: (_, next) => `Stuck boards go on, ${repeats(next)}`,
    tip: 'Stuck? A clean-up sweeps away small tiles and clears your undo history.',
  },
  mergeHelper: {
    name: 'Copilot',
    effect: (_, next) => `Slides while you pause, ${every(next)}`,
    tip: 'Stop for two seconds and it takes over. Any slide of yours takes back control.',
  },
  mergeWild: {
    name: 'Wildcards',
    effect: () => 'Some new tiles are stars, which get along with most numbers',
    tip: 'A star merges with any number up to its limit, but never with another star. It’s an ego thing.',
  },
  mergeNext: {
    name: 'while (true)',
    effect: () => 'Your copilot buys the next board',
    tip: 'Your copilot now goes from board to board, as long as there is sand.',
  },
  towerDesk: { name: 'Open Hanoi', effect: () => 'A new game, which pays chips' },
  towerCrew: { name: 'Deploy an agent', effect: crew },
  towerPace: { name: 'Faster agents', effect: pace },
  towerDisks: {
    name: 'Taller towers',
    effect: (now, next) => `${now} → ${next} disks, for you and your agents`,
  },
  towerPeg: {
    name: 'Fourth peg',
    effect: () => 'Far fewer moves, for you and your agents',
    tip: 'Your next tower has a spare peg. 10 disks take 49 moves instead of 1,023.',
  },
  towerUndo: {
    name: 'Undo',
    effect: () => 'Undo up to the last 100 moves',
    tip: 'You can undo the last 100 moves until the tower is complete. Each undo takes a move off the count and restores any special use you spent.',
  },
  towerGuide: {
    name: 'Guide',
    effect: () => 'Arrows show the best next move',
    tip: 'Lift where the arrow points up, drop where it points down.',
  },
  towerFlawless: {
    name: 'Flawless',
    effect: () => 'Perfect towers in a row pay up to ×3',
    tip: 'Match or beat the target to boost the next tower, up to ×3. Finish over target and the bonus resets.',
  },
  towerGrip: {
    name: 'Batching',
    effect: (_, next) => `You and your agents move ${next} disks at once`,
    tip: 'From the next tower on, disks travel in blocks. Your agents do the same.',
  },
  towerHelper: {
    name: 'Copilot',
    effect: (_, next) => `Moves while you pause, ${every(next)}`,
    tip: 'Stop for two seconds and it takes over, always with the best move.',
  },
  towerLoose: {
    name: 'Force push',
    effect: (_, next) => `Put a disk on a smaller one, ${repeats(next)}`,
    tip: 'Drop onto a smaller disk to spend a use. Beat the target for extra chips.',
  },
  towerNext: {
    name: 'while (true)',
    effect: () => 'Your copilot sets up the next tower',
    tip: 'Your copilot now goes from tower to tower.',
  },
  snakeDesk: { name: 'Open Snake', effect: () => 'A new game, which pays charge' },
  snakeYield: { name: 'Fast charging', effect: multiplies('charge') },
  snakeCrew: { name: 'Deploy an agent', effect: crew },
  snakePace: { name: 'Faster agents', effect: pace },
  snakeLogic: {
    name: 'Teach lookahead',
    effect: levels(
      'Agents keep out of tight corners',
      'Agents always leave a way out',
      'Agents fill the whole court',
    ),
    tip: 'Your agents just got smarter. Your copilot learns the same.',
  },
  snakeCourt: {
    name: 'Larger courts',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} squares, for you and your agents`,
    tip: 'From the next run on, there is more room, and every bite pays more.',
  },
  snakeSpeed: {
    name: 'Faster speeds',
    effect: levels('Choose Fast, which pays ×1.4', 'Choose Frantic, which pays ×2'),
    tip: (at) => `Pick the speed ${at}, whenever you like.`,
  },
  snakeFood: {
    name: 'Second helping',
    effect: (_, next) => `${next + 1} pieces of food at once on your court`,
    tip: 'More food lies around now, so the next bite is never far.',
  },
  snakeGold: {
    name: 'Golden food',
    effect: () => 'Every few bites, a star that pays ×5',
    tip: 'Stars pay five bites at once, but don’t stay for long.',
  },
  snakeBrake: {
    name: 'Breakpoint',
    effect: (_, next) => `Stop just before a crash, ${repeats(next)} a run`,
    tip: 'Your snake now stops at the last moment. Take your time and pick a way out.',
  },
  snakeSkin: {
    name: 'Crash recovery',
    effect: (_, next) => `Survive a crash, ${repeats(next)} a run`,
    tip: 'You usually lose half your tail, more if you’re boxed in. Each bite still pays the same.',
  },
  snakeHelper: {
    name: 'Copilot',
    effect: (_, next) => `Steers while you pause, ${every(next)}`,
    tip: 'Pause for two seconds and it takes over. Any turn of yours takes back control.',
  },
  snakeOpen: {
    name: 'Overflow',
    effect: () => 'Leave on one side, come in on the other',
    tip: 'Walls are open now. Only your own tail can stop you.',
  },
  snakeReach: {
    name: 'Prefetch',
    effect: (_, next) => `Catch food ${next === 1 ? 'a square' : `${next} squares`} ahead`,
    tip: 'Food straight ahead is yours before you reach it.',
  },
  snakeNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next run',
    tip: 'Your copilot now goes from run to run.',
  },
  plug: {
    name: 'Plug',
    effect: (_, next) =>
      next === 1 ? 'Run agents or boards on charge' : `${next} things on charge at once`,
    tip: 'Now other games have a switch for their agents and one for their board. Try one.',
  },
  voltage: {
    name: 'Voltage',
    effect: (now, next) =>
      now ? `Plugged in: ×${times(now)} → ×${times(next)}` : 'Whatever is plugged in works harder',
    tip: 'Whatever is plugged in works harder, for the same charge.',
  },
  surge: {
    name: 'Turbo',
    effect: (_, next) => `One game pays ×${times(next)} for a while`,
    tip: 'In any other game, pick how long. Its boards and agents pay more until then.',
  },
  nights: {
    name: 'Uptime',
    effect: (now, next) =>
      now === next
        ? 'No time limit, even before this upgrade'
        : `Agents run on without you: ${now} → ${next} h`,
  },
  overtime: { name: 'More cores', effect: multiplies('speed for all agents') },
  calendar: { name: 'Moore’s law', effect: multiplies('for everything') },
  queue: {
    name: 'Queue',
    effect: (now, next) =>
      now === 0 ? 'Buys things once there is enough' : `${now} → ${next} things`,
    tip: 'Tap what you can’t afford yet. It is bought as soon as you can, even while you’re away. Upgrades stay in the queue for their next level.',
  },
  habits: {
    name: 'Dotfiles',
    effect: () => 'Tools you had before come back by themselves',
    tip: 'Each version now gets your tools back as soon as there is enough. This one stays for good.',
  },
  sudokuDesk: { name: 'Sudoku', effect: () => 'Pays tokens' },
  sudokuYield: { name: 'Better tokenizer', effect: multiplies('tokens') },
  sudokuCrew: { name: 'Deploy an agent', effect: crew },
  sudokuPace: { name: 'Faster agents', effect: pace },
  sudokuMarks: {
    name: 'Pencil marks',
    effect: () => 'Every cell shows what it may still hold',
    tip: 'Small digits are possibilities. In Cross out mode, pick a digit to hide it. Pick it again to bring it back.',
  },
  sudokuLast: {
    name: 'Autocomplete',
    effect: () => 'The last gap of a row, column or box fills itself',
    tip: 'Once a single gap is left in a row, column or box, it closes by itself.',
  },
  sudokuGrids: {
    name: 'Larger grids',
    effect: levels('6 × 6, for you and your agents', '9 × 9, for you and your agents'),
    tip: (at) => `Pick the size ${at}. Large grids pay far more.`,
  },
  sudokuEraser: {
    name: 'Eraser',
    effect: (_, next) =>
      next === 1
        ? 'One more mistake allowed on each grid'
        : `${next} more mistakes allowed on each grid`,
    tip: 'The third mistake usually ends a grid. Erased ones don’t count, and don’t cost any pay.',
  },
  sudokuHouse: {
    name: 'Full house',
    effect: () => 'Every full row, column and box pays at once',
    tip: 'Fill one digit that completes several at once. That pays far more than one by one.',
  },
  sudokuGrades: {
    name: 'Harder grids',
    effect: levels('Tricky grids pay more', 'Hard grids pay more', 'Fiendish grids pay the most'),
    tip: (at) => `Pick the grade of 9 × 9 grids ${at}. You still never have to guess.`,
  },
  sudokuHelper: {
    name: 'Copilot',
    effect: (_, next) => `Writes digits for you, ${every(next)}`,
    tip: 'It works on your grid while this page is open, with the techniques you have studied.',
  },
  sudokuDominoes: {
    name: 'Tab, tab, tab',
    effect: () => 'Cells with one choice left fill themselves',
    tip: 'One good digit can now set off a whole row of others.',
  },
  sudokuStamp: {
    name: 'Replace all',
    effect: (_, next) => `Writes one digit everywhere, ${repeats(next)} a grid`,
    tip: 'Pick All, then a digit. Every cell of it is filled at once.',
  },
  sudokuNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next grid',
    tip: 'Your copilot now goes from grid to grid.',
  },
  studyLines: {
    name: 'Attention',
    effect: () => 'Logic agents pay ×2, Sudoku agents get better',
  },
  studyPairs: { name: 'Reflection', effect: () => 'Logic agents pay ×2, Sudoku agents get better' },
  studyWings: {
    name: 'Tree search',
    effect: () => 'Logic agents pay ×2, Sudoku agents get better',
  },
  studyPractice: { name: 'Mechanical keyboard', effect: multiplies('for boards by hand') },
  studyTempo: { name: 'Low latency', effect: multiplies('speed for copilots') },
  studyOffices: {
    name: 'Subagents',
    effect: (now, next) => `${next - now} more agents for every game`,
  },
  studyShifts: { name: 'Parallelism', effect: multiplies('speed for all agents') },
  studyReviews: { name: 'Distillation', effect: multiplies('from every parameter') },
  pipesDesk: { name: 'Pipes', effect: () => 'Pays bandwidth' },
  pipesYield: { name: 'Wider pipes', effect: multiplies('bandwidth') },
  pipesCrew: { name: 'Deploy an agent', effect: crew },
  pipesPace: { name: 'Faster agents', effect: pace },
  pipesLogic: {
    name: 'Teach routing',
    effect: levels(
      'Agents work their way in from the edges',
      'Agents turn only what fits one way',
      'Agents see the whole board at once',
    ),
    tip: 'Your agents waste fewer turns now.',
  },
  pipesTurn: {
    name: 'Full duplex',
    effect: () => 'Tiles turn left as well',
    tip: 'Right-click or hold to reverse your chosen direction. The shortcut always turns left.',
  },
  pipesSnug: {
    name: 'Plug and play',
    effect: () => 'Tiles beside water turn themselves if they fit one way',
    tip: 'Bring water to a tile. If it fits only one way, it turns by itself, and so may the next. It never argues with the one that you turned last.',
  },
  pipesWorks: {
    name: 'Larger networks',
    effect: levels(
      '7 × 9, for you and your agents',
      '9 × 11, for you and your agents',
      '11 × 15, for you and your agents',
    ),
    tip: (at) => `Pick the size ${at}. Large networks pay far more.`,
  },
  pipesThrift: {
    name: 'Code golf',
    effect: () => 'Fewer turns than needed pay up to ×2',
    tip: 'Turns that a tool makes for you don’t count. Save as many as you can.',
  },
  pipesPressure: {
    name: 'Burst',
    effect: () => 'Water that rushes into many tiles pays at once',
    tip: 'Get everything ready behind one tile, then turn it last.',
  },
  pipesPatch: {
    name: 'Patches',
    effect: (_, next) => (next === 1 ? 'One tile may stay dry' : `${next} tiles may stay dry`),
    tip: 'Each patch lets you finish with one more dry tile. The counter already allows for them.',
  },
  pipesRubber: {
    name: 'Adapter',
    effect: (_, next) => `Fits anywhere, ${repeats(next)} a board`,
    tip: 'Pick Adapter, then a tile. It takes in water from every side.',
  },
  pipesHelper: {
    name: 'Copilot',
    effect: (_, next) => `Turns tiles for you, ${every(next)}`,
    tip: 'It works on your board while this page is open. Where a tile fits several ways, it may pause for a moment to look clever.',
  },
  pipesNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next board',
    tip: 'Your copilot now goes from board to board.',
  },
  main: {
    name: 'Pipeline',
    effect: (now, next) =>
      now === 0
        ? 'A line through three games, so agents help each other'
        : `${now} → ${next} games`,
    tip: 'Every agent upstream raises the pay of the games after it. Put what you need most last.',
  },
  nonogramDesk: { name: 'Nonogram', effect: () => 'Pays pixels' },
  nonogramYield: { name: 'Higher resolution', effect: multiplies('pixels') },
  nonogramCrew: { name: 'Deploy an agent', effect: crew },
  nonogramPace: { name: 'Faster agents', effect: pace },
  nonogramLogic: {
    name: 'Teach drawing',
    effect: levels(
      'Agents go where something has changed',
      'Agents start where clues tell the most',
      'Agents paint two squares with each stroke',
    ),
    tip: 'Your agents just got smarter. Your copilot learns the same.',
  },
  nonogramCrosses: {
    name: 'Crosses',
    effect: () => 'Finished rows and columns cross out what is left',
    tip: 'Once a row or column has all its paint, the rest of it gets its crosses.',
  },
  nonogramSizes: {
    name: 'Larger pictures',
    effect: levels(
      '8 × 8 for you and your agents, with new sets to hang',
      '10 × 10 for you and your agents, with new sets to hang',
      '15 × 15 for you and your agents, with a new set to hang',
    ),
    tip: (at) => `Pick the size ${at}. Large pictures pay far more.`,
  },
  nonogramEraser: {
    name: 'Eraser',
    effect: (_, next) =>
      next === 1
        ? 'One more mistake allowed on each picture'
        : `${next} more mistakes allowed on each picture`,
    tip: 'The third mistake usually ends a picture. Erased ones don’t count, and don’t cost any pay.',
  },
  nonogramLines: {
    name: 'Scan lines',
    effect: () => 'Every finished row and column pays at once',
    tip: 'Finish several with one square. That pays far more than one by one.',
  },
  nonogramRunning: {
    name: 'Flood fill',
    effect: () => 'Paint runs on to whatever follows from it',
    tip: 'A square now paints whatever is certain in its row and column.',
  },
  nonogramStart: {
    name: 'Seed',
    effect: (_, next) =>
      next === 1
        ? 'One line is painted from the start'
        : `${next} lines are painted from the start`,
    tip: 'Each picture begins with some rows or columns done.',
  },
  nonogramRoller: {
    name: 'Roller',
    effect: (_, next) => `Paints a whole line, ${repeats(next)} a picture`,
    tip: 'Pick Roller, then a clue to finish its row or column. Pick a square to roll its row.',
  },
  nonogramHelper: {
    name: 'Copilot',
    effect: (_, next) => `Paints squares for you, ${every(next)}`,
    tip: 'It works on your picture while this page is open, wherever the clues allow it.',
  },
  nonogramNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next picture',
    tip: 'Your copilot now goes from picture to picture.',
  },
  arrowsDesk: { name: 'Arrows', effect: () => 'Pays signals' },
  arrowsYield: { name: 'Signal boost', effect: multiplies('signals') },
  arrowsCrew: { name: 'Deploy an agent', effect: crew },
  arrowsPace: { name: 'Faster agents', effect: pace },
  arrowsLogic: {
    name: 'Teach foresight',
    effect: levels(
      'Agents look whether the way is clear',
      'Agents follow a chain once it starts',
      'Agents clear the way for a long chain first',
    ),
    tip: 'Your agents just got smarter. Your copilot learns the same.',
  },
  arrowsTrace: {
    name: 'Stack trace',
    effect: () => 'Shows which arrows can leave',
    tip: 'Arrows in colour have a clear way.',
  },
  arrowsSizes: {
    name: 'Larger boards',
    effect: levels(
      '7 × 8, for you and your agents',
      '9 × 11, for you and your agents',
      '12 × 15, for you and your agents',
    ),
    tip: (at) => `Pick the size ${at}. Large boards pay far more.`,
  },
  arrowsFlush: {
    name: 'Flush',
    effect: () => 'Once no arrow blocks another, they all leave',
    tip: 'Undo the last knot, and the rest goes by itself.',
  },
  arrowsGrace: {
    name: 'Soft fail',
    effect: (_, next) =>
      `${next === 1 ? 'One blocked tap' : `${next} blocked taps`} a board won’t break a chain`,
    tip: 'Your first blocked launches during a chain spend a use to keep it going.',
  },
  arrowsChain: {
    name: 'Tail calls',
    effect: (now, next) => `Each link adds +${100 + 50 * now}% → +${100 + 50 * next}%`,
    tip: 'Long chains pay far more now. Look ahead before you start one.',
  },
  arrowsBuffer: {
    name: 'Buffer',
    effect: (_, next) =>
      next === 1
        ? 'An arrow set free one move earlier carries on a chain, too'
        : `So does one set free ${next} moves earlier`,
    tip: 'While the chain is alive, you can also launch arrows you freed a few moves back.',
  },
  arrowsForce: {
    name: 'Override',
    effect: (_, next) => `Sends off a blocked arrow, ${repeats(next)} a board`,
    tip: 'Force a blocked arrow through to keep your chain. A clear arrow launches normally and costs no uses.',
  },
  arrowsHelper: {
    name: 'Copilot',
    effect: (_, next) => `Sends off arrows for you, ${every(next)}`,
    tip: 'It works on your board while this page is open, and follows your chains.',
  },
  arrowsNext: {
    name: 'while (true)',
    effect: () => 'Your copilot starts the next board',
    tip: 'Your copilot now goes from board to board.',
  },
  hooks: {
    name: 'Hooks',
    effect: (now, next) =>
      now === 0 ? 'A rule of your own: when this happens, do that' : `${now} → ${next} hooks`,
    tip: 'Write it on this page. It works in every game, and also while you’re away.',
  },
  hookEffects: {
    name: 'Tool use',
    effect: levels(
      'Hooks can put agents to work overtime',
      'Hooks can start a turbo',
      'Hooks can go shopping',
      'Hooks can refresh your context',
      'Hooks can train a new version',
    ),
    tip: 'Your hooks can do one thing more. When it sets off another hook, that one is stronger.',
  },
  hookEvents: {
    name: 'Event listener',
    effect: levels(
      'Hooks notice when agents win',
      'Hooks notice five wins in a row',
      'Hooks notice a turbo',
      'Hooks notice what is bought',
      'Hooks notice when you come back',
      'Hooks notice a new version',
    ),
    tip: 'Your hooks can wait for one thing more. Some rare ones are far stronger.',
  },
  hookGain: { name: 'Amplifier', effect: multiplies('for every hook') },
  hookRelay: {
    name: 'Repeater',
    effect: (now, next) => `+${times(now * 100)}% → +${times(next * 100)}% for each hook before it`,
  },
  mainStrength: {
    name: 'Throughput',
    effect: (now, next) => `+${times(now * 100)}% → +${times(next * 100)}% for each agent upstream`,
  },
  passwordDesk: { name: 'Password', effect: () => 'Pays in what its games make' },
  passwordNotes: {
    name: 'Notes',
    effect: () => 'Strike out what can’t be right, and count what can',
    tip: 'Pick a slot, and every game that can’t be in it is struck out. You may still insist.',
  },
  passwordFill: {
    name: 'Autofill',
    effect: () => 'Fills in a code that can still be right',
    tip: (at) =>
      `The button ${at} fills empty slots, keeping your picks if they fit the clues. If they don’t, or all slots are full, it rolls the whole guess again.`,
  },
  passwordSizes: {
    name: 'Stronger passwords',
    effect: levels(
      '3 slots, 6 games to choose from',
      '4 slots, 6 games to choose from',
      '4 slots, 8 games to choose from',
      '5 slots, 8 games to choose from',
    ),
    tip: 'Harder to guess, more to win. Already picked a game or tried a guess? This upgrade waits for the next lock.',
  },
  passwordSticky: {
    name: 'Sticky note',
    effect: () => 'One game of every password is on it',
    tip: 'Under the keyboard, of course. The game on the note is in the right slot. If you’ve started a guess, look for it on the next lock.',
  },
  passwordHelper: {
    name: 'Codebreaker',
    effect: () => 'Cracks locks by itself',
    tip: 'It carries on wherever you are. Crack a lock before it tries anything, and there is four times as much behind it.',
  },
  reversiDesk: { name: 'Reversi', effect: () => 'Pays in what the last version made' },
  reversiHint: {
    name: 'Second opinion',
    effect: () => 'Shows where this version would go',
    tip: 'The dashed ring is what it suggests. It is always sure, and sometimes right.',
  },
  reversiUndo: {
    name: 'Undo',
    effect: levels('Take back a move on each board', 'Take back 3 moves on each board'),
    tip: (at) =>
      `The button ${at} takes back your last move, and the answer to it. The other side acts as if nothing had happened.`,
  },
  reversiBoard: {
    name: 'Full board',
    effect: () => '8 × 8, with more discs to win',
    tip: 'Boards are 8 × 8 from now on, except for one that you have begun. More room to win, and to be sorry.',
  },
  reversiCorner: {
    name: 'Handicap',
    effect: () => 'One corner is yours from the start',
    tip: 'Nobody can ever turn over a corner. The last version calls it cheating. You call it experience.',
  },
  reversiHelper: {
    name: 'Autoplay',
    effect: () => 'This version plays by itself',
    tip: 'It keeps playing while you’re in other games. Make a move or undo one and it gives you a minute to think. Time away counts.',
  },
  lifeDesk: { name: 'Life', effect: () => 'Survivors help your agents' },
  lifeSight: {
    name: 'Preview',
    effect: levels('See your cells one step ahead', 'See your cells 4 steps ahead'),
    tip: 'The dots show who will be alive by then. After that, it’s up to fate again.',
  },
  lifeMemory: {
    name: 'Seed bank',
    effect: () => 'Brings back what the crew at work grew from',
    tip: (at) =>
      `The button ${at} puts the crew at work back where it started. Move one cell, and take all the credit.`,
  },
  lifePace: {
    name: 'Time lapse',
    effect: levels('Your runs are 3 times as fast', 'Your runs are 10 times as fast'),
    tip: 'This is for your own runs only. The gardener has all the time in the world.',
  },
  lifeHelper: {
    name: 'Gardener',
    effect: () => 'Keeps trying out cells by itself',
    tip: 'It takes the crew at work, moves or adds a cell or two, and hopes. Wherever you are, it goes on hoping.',
  },
}

export default upgrades
