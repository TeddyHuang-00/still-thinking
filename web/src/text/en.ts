import type { GameId, SetView, Talent, Upgrade } from '../engine/protocol'
import { amount, count, duration, price, times } from './format'

type Set = SetView['set']

/** What the next level does, given what the upgrade is worth now and then. */
type Effect = (now: number, next: number) => string

interface Sold {
  name: string
  /** A few words for the shop. */
  effect: Effect
  /** How to use it, shown beside the board after buying. Only for tools. */
  tip?: string
  /** A key that does the same. Not shown on touch screens. */
  key?: string
}

const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`
/** The same for what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)
const crew: Effect = (now, next) =>
  now === 0 ? 'Plays on its own, day and night' : `${now} → ${next} bots`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} moves a second`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''
const repeats = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`)
const every = (moves: number) =>
  moves < 1 ? `one every ${times(1 / moves)} s` : `${times(moves)} a second`

const upgrades: Record<Upgrade, Sold> = {
  minesYield: { name: 'Richer ground', effect: multiplies('ore') },
  minesCrew: { name: 'Hire a bot', effect: crew },
  minesPace: { name: 'Quicker bots', effect: pace },
  minesLogic: {
    name: 'Teach logic',
    effect: levels(
      'Bots read one number at a time',
      'Bots compare two numbers',
      'Bots guess where it is safest',
    ),
    tip: 'Your bots just got smarter. A helping hand on your own board learns the same.',
  },
  minesChord: {
    name: 'Quick dig',
    effect: () => 'Dig all around a number at once',
    tip: 'Flag a number’s mines, then dig the number itself. The rest around it opens.',
  },
  minesFlags: {
    name: 'Auto-flag',
    effect: () => 'Obvious mines get their flag for free',
    tip: 'When only mines are left around a number, they are flagged for you.',
  },
  minesChain: {
    name: 'Winning chain',
    effect: () => 'Wins in a row pay up to ×3',
    tip: 'Wins now pile up in a haul. Bank it in time: a mine costs all of it.',
  },
  minesPlots: {
    name: 'Larger boards',
    effect: levels(
      'Medium boards, for you and your bots',
      'Large boards, for you and your bots',
      'Huge boards, for you and your bots',
      'Expert boards: 16 by 30, with 99 mines',
    ),
    tip: 'Pick the size below your board. Your bots have their own choice further down.',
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
    name: 'Helping hand',
    effect: (_, next) => `Makes sure moves for you, ${every(next)}`,
    tip: 'It plays your board while this page is open, and knows what your bots know.',
  },
  minesVeins: {
    name: 'Glitter',
    effect: (_, next) => `${next === 1 ? 'A square' : `${next} squares`} a board pays at once`,
    tip: 'Glittering squares are safe and pay as soon as you dig them.',
  },
  minesBlast: {
    name: 'Dynamite',
    effect: (_, next) => `Blast 3 × 3 squares, ${repeats(next)} a board`,
    tip: 'Pick Blast, then a square. Mines in the blast become flags.',
    key: 'B',
  },
  minesDensity: {
    name: 'Pick your mines',
    effect: () => 'Choose few, or many for more ore',
    tip: 'Few mines make quick boards, many pay more. You still never have to guess.',
  },
  minesNext: {
    name: 'Endless boards',
    effect: () => 'Your helper starts the next board',
    tip: 'Your helper now goes from board to board, and banks a full chain.',
  },
  mergeDesk: {
    name: 'Open 2048',
    effect: () => 'A new game, which pays alloy',
  },
  mergeYield: { name: 'Better moulds', effect: multiplies('alloy') },
  mergeCrew: { name: 'Hire a bot', effect: crew },
  mergePace: { name: 'Quicker bots', effect: pace },
  mergeLogic: {
    name: 'Teach strategy',
    effect: levels(
      'Bots push tiles into a corner',
      'Bots try each move first',
      'Bots plan for the next tile',
      'Bots look further when it’s crowded',
    ),
    tip: 'Your bots just got smarter. A helping hand on your own board learns the same.',
  },
  mergeGrid: {
    name: '5 × 5 board',
    effect: () => 'Room for far higher tiles',
    tip: 'Your next board has 25 cells. Bots switch too, as they start new boards.',
  },
  mergeUndo: {
    name: 'Undo',
    effect: levels('Take back a slide', 'Take back 3 slides a board', 'Take back 9 slides a board'),
    tip: 'Regret a slide? Take it back with the button below the board.',
    key: 'U',
  },
  mergeCombo: {
    name: 'Combo',
    effect: () => 'Merge on every slide for up to ×3',
    tip: 'Each slide that merges raises the combo. One that doesn’t halves it.',
  },
  mergeHammer: {
    name: 'Hammer',
    effect: (_, next) => `Smash ${next === 1 ? 'a tile' : `${next} tiles`} on every board`,
    tip: 'Pick the hammer, then the tile that is in your way.',
    key: 'H',
  },
  mergeSeeds: {
    name: 'Bigger tiles',
    effect: (now, next) => `Start with ${2 ** (next + 1)}s instead of ${2 ** (now + 1)}s`,
    tip: 'Every tile just doubled, and new ones start higher from now on.',
  },
  mergeRescue: {
    name: 'Second wind',
    effect: (_, next) => `Stuck boards go on, ${repeats(next)}`,
    tip: 'When you are stuck, the smaller half of the tiles vanishes and you play on.',
  },
  mergeHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Slides while you pause, ${every(next)}`,
    tip: 'Stop for two seconds and it takes over. Any slide of yours takes back control.',
  },
  mergeWild: {
    name: 'Wild tiles',
    effect: () => 'Some new tiles merge with any other',
    tip: 'A star merges with any tile but the very highest. Save it for a big one.',
  },
  mergeNext: {
    name: 'Endless boards',
    effect: () => 'Your helper buys the next board',
    tip: 'Your helper now goes from board to board, as long as there is ore.',
  },
  towerDesk: { name: 'Open Hanoi', effect: () => 'A new game, which pays hours' },
  towerCrew: { name: 'Hire a bot', effect: crew },
  towerPace: { name: 'Quicker bots', effect: pace },
  towerDisks: { name: 'Taller towers', effect: (now, next) => `${now} → ${next} disks` },
  towerPeg: {
    name: 'Fourth peg',
    effect: () => 'Far fewer moves for tall towers',
    tip: 'Your next tower has a spare peg. 10 disks take 49 moves instead of 1,023.',
  },
  towerUndo: {
    name: 'Undo',
    effect: () => 'Take back moves, as many as you like',
    tip: 'Moves you take back don’t count.',
    key: 'U',
  },
  towerGuide: {
    name: 'Guide',
    effect: () => 'Arrows show the best next move',
    tip: 'Lift where the arrow points up, drop where it points down.',
  },
  towerFlawless: {
    name: 'Flawless',
    effect: () => 'Perfect towers in a row pay up to ×3',
    tip: 'Finish in the fewest moves to raise the bonus. One wasted move resets it.',
  },
  towerGrip: {
    name: 'Firm grip',
    effect: (_, next) => `Carry ${next} disks at once`,
    tip: 'From the next tower on, disks travel in blocks. Bots carry them too.',
  },
  towerHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Moves while you pause, ${every(next)}`,
    tip: 'Stop for two seconds and it takes over, always with the best move.',
  },
  towerLoose: {
    name: 'Bend the rule',
    effect: (_, next) => `Put a disk on a smaller one, ${repeats(next)}`,
    tip: 'Just try it: drop a disk on a smaller one. Fewer moves than the fewest pay extra.',
  },
  towerNext: {
    name: 'Endless towers',
    effect: () => 'Your helper sets up the next tower',
    tip: 'Your helper now goes from tower to tower.',
  },
  snakeDesk: { name: 'Open Snake', effect: () => 'A new game, which pays charge' },
  snakeYield: { name: 'Juicier food', effect: multiplies('charge') },
  snakeCrew: { name: 'Hire a bot', effect: crew },
  snakePace: { name: 'Quicker bots', effect: pace },
  snakeLogic: {
    name: 'Teach foresight',
    effect: levels(
      'Bots keep out of tight corners',
      'Bots always leave a way out',
      'Bots fill the whole court',
    ),
    tip: 'Your bots just got smarter. A helping hand on your own court learns the same.',
  },
  snakeCourt: {
    name: 'Larger courts',
    effect: (now, next) => `${now} × ${now} → ${next} × ${next} squares`,
    tip: 'From the next run on, there is more room, and every bite pays more.',
  },
  snakeSpeed: {
    name: 'Faster speeds',
    effect: levels('Choose Fast, which pays ×1.4', 'Choose Frantic, which pays ×2'),
    tip: 'Pick the speed below the court, whenever you like.',
  },
  snakeFood: {
    name: 'Second helping',
    effect: (_, next) => `${next + 1} pieces of food at once`,
    tip: 'More food lies around now, so the next bite is never far.',
  },
  snakeGold: {
    name: 'Golden food',
    effect: () => 'Every few bites, a star that pays ×5',
    tip: 'Stars pay five bites at once, but don’t stay for long.',
  },
  snakeBrake: {
    name: 'Cold feet',
    effect: (_, next) => `Stop just before a crash, ${repeats(next)} a run`,
    tip: 'Your snake now stops at the last moment. Take your time and pick a way out.',
  },
  snakeSkin: {
    name: 'Shed skin',
    effect: (_, next) => `A crash costs half your tail, ${repeats(next)} a run`,
    tip: 'You lose half the tail but go on, and bites keep paying as much as before.',
  },
  snakeHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Steers while you pause, ${every(next)}`,
    tip: 'Pause for two seconds and it takes over. Any turn of yours takes back control.',
  },
  snakeOpen: {
    name: 'Open walls',
    effect: () => 'Leave on one side, come in on the other',
    tip: 'Walls are open now. Only your own tail can stop you.',
  },
  snakeReach: {
    name: 'Long tongue',
    effect: (_, next) => `Catch food ${next === 1 ? 'a square' : `${next} squares`} ahead`,
    tip: 'Food straight ahead is yours before you reach it.',
  },
  snakeNext: {
    name: 'Endless runs',
    effect: () => 'Your helper starts the next run',
    tip: 'Your helper now goes from run to run.',
  },
  plug: {
    name: 'Plug',
    effect: (_, next) =>
      next === 1 ? 'Run bots or boards on charge' : `${next} things on charge at once`,
    tip: 'Now other games have a switch beside their bots and their board. Try one.',
  },
  voltage: {
    name: 'Voltage',
    effect: (now, next) => `Plugged in: ×${times(now)} → ×${times(next)}`,
    tip: 'Whatever is plugged in works harder, for the same charge.',
  },
  surge: {
    name: 'Surge',
    effect: (_, next) => `One game pays ×${times(next)} for a while`,
    tip: 'Beside every other board, pick how long. That game’s boards and bots pay more.',
    key: 'C',
  },
  nights: {
    name: 'Longer nights',
    effect: (now, next) => `${now} → ${next} h of bots while you’re away`,
  },
  overtime: { name: 'Overtime', effect: multiplies('speed for all bots') },
  calendar: { name: 'Calendar', effect: multiplies('for everything') },
  queue: {
    name: 'Shopping list',
    effect: (now, next) =>
      now === 0 ? 'Buys things once there is enough' : `${now} → ${next} things`,
    tip: 'Tap what you can’t afford yet. It is bought as soon as you can, even while you’re away. Upgrades stay on the list for their next level.',
  },
  habits: {
    name: 'Old habits',
    effect: () => 'Tools you had before come back by themselves',
    tip: 'Each edition now returns your tools as soon as there is enough. This one stays for good.',
  },
  sudokuDesk: { name: 'Sudoku', effect: () => 'Pays insight' },
  sudokuYield: { name: 'Deeper insight', effect: multiplies('insight') },
  sudokuCrew: { name: 'Hire a bot', effect: crew },
  sudokuPace: { name: 'Quicker bots', effect: pace },
  sudokuMarks: {
    name: 'Pencil marks',
    effect: () => 'Every cell shows what it may still hold',
    tip: 'Small digits show what is possible. Switch to Cross out to remove one yourself.',
    key: 'X',
  },
  sudokuLast: {
    name: 'Last one',
    effect: () => 'The last gap of a row, column or box fills itself',
    tip: 'Once a single gap is left in a row, column or box, it closes by itself.',
  },
  sudokuGrids: {
    name: 'Larger grids',
    effect: levels('6 × 6, for you and your bots', '9 × 9, for you and your bots'),
    tip: 'Pick the size below the grid. Large grids pay far more.',
  },
  sudokuEraser: {
    name: 'Eraser',
    effect: (_, next) => `Forgives ${next === 1 ? 'a wrong digit' : `${next} wrong digits`} a grid`,
    tip: 'Your first mistakes on every grid don’t count.',
  },
  sudokuHouse: {
    name: 'Full house',
    effect: () => 'Every full row, column and box pays at once',
    tip: 'Fill one digit that completes several at once. That pays far more than one by one.',
  },
  sudokuGrades: {
    name: 'Harder grids',
    effect: levels('Tricky grids pay more', 'Hard grids pay more', 'Fiendish grids pay the most'),
    tip: 'Pick the grade of 9 × 9 grids below. You still never have to guess.',
  },
  sudokuHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Writes digits for you, ${every(next)}`,
    tip: 'It works on your grid while this page is open, with the techniques you have studied.',
  },
  sudokuDominoes: {
    name: 'Dominoes',
    effect: () => 'Cells with one choice left fill themselves',
    tip: 'One good digit can now set off a whole row of others.',
  },
  sudokuStamp: {
    name: 'Rubber stamp',
    effect: (_, next) => `Writes one digit everywhere, ${repeats(next)} a grid`,
    tip: 'Pick Stamp, then a digit. All of its cells are filled at once.',
    key: 'S',
  },
  sudokuNext: {
    name: 'Endless grids',
    effect: () => 'Your helper starts the next grid',
    tip: 'Your helper now goes from grid to grid.',
  },
  studyLines: {
    name: 'Lines',
    effect: () => 'Logic bots pay ×2, Sudoku bots get better',
  },
  studyPairs: { name: 'Pairs', effect: () => 'Logic bots pay ×2, Sudoku bots get better' },
  studyWings: { name: 'Wings', effect: () => 'Logic bots pay ×2, Sudoku bots get better' },
  studyPractice: { name: 'Practice', effect: multiplies('for boards by hand') },
  studyTempo: { name: 'Tempo', effect: multiplies('speed for helping hands') },
  studyOffices: {
    name: 'Offices',
    effect: (now, next) => `${next - now} more bots in every crew`,
  },
  studyShifts: { name: 'Shifts', effect: multiplies('speed for all bots') },
  studyReviews: { name: 'Reviews', effect: multiplies('from every acclaim') },
  pipesDesk: { name: 'Pipes', effect: () => 'Pays flow' },
  pipesYield: { name: 'Wider pipes', effect: multiplies('flow') },
  pipesCrew: { name: 'Hire a bot', effect: crew },
  pipesPace: { name: 'Quicker bots', effect: pace },
  pipesLogic: {
    name: 'Teach plumbing',
    effect: levels(
      'Bots work their way in from the edges',
      'Bots turn only what fits one way',
      'Bots see the whole board at once',
    ),
    tip: 'Your bots waste fewer turns now.',
  },
  pipesTurn: {
    name: 'Both ways',
    effect: () => 'Tiles turn left as well',
    tip: 'Right-click or hold a tile to turn it left.',
    key: 'Q',
  },
  pipesSnug: {
    name: 'Snug fit',
    effect: () => 'Tiles beside water turn themselves if they fit one way',
    tip: 'Bring water to a tile. If it fits only one way, it turns by itself, and so may the next.',
  },
  pipesWorks: {
    name: 'Larger works',
    effect: levels(
      '7 × 9, for you and your bots',
      '9 × 11, for you and your bots',
      '11 × 15, for you and your bots',
    ),
    tip: 'Pick the size below the board. Large works pay far more.',
  },
  pipesThrift: {
    name: 'Thrift',
    effect: () => 'Fewer turns than needed pay up to ×2',
    tip: 'Turns that a tool makes for you don’t count. Save as many as you can.',
  },
  pipesPressure: {
    name: 'Pressure',
    effect: () => 'Water that rushes into many tiles pays at once',
    tip: 'Get everything ready behind one tile, then turn it last.',
  },
  pipesPatch: {
    name: 'Patches',
    effect: (_, next) => (next === 1 ? 'One tile may stay dry' : `${next} tiles may stay dry`),
    tip: 'A board is done although a tile or two are still dry.',
  },
  pipesRubber: {
    name: 'Rubber piece',
    effect: (_, next) => `Fits anywhere, ${repeats(next)} a board`,
    tip: 'Pick Rubber, then a tile. It takes in water from every side.',
    key: 'R',
  },
  pipesHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Turns tiles for you, ${every(next)}`,
    tip: 'It works on your board while this page is open, wherever a tile fits one way.',
  },
  pipesNext: {
    name: 'Endless works',
    effect: () => 'Your helper starts the next board',
    tip: 'Your helper now goes from board to board.',
  },
  main: {
    name: 'The main',
    effect: (now, next) =>
      now === 0 ? 'A pipe through three games, so bots help each other' : `${now} → ${next} games`,
    tip: 'Every bot upstream raises the pay of the games after it. Put what you need most last.',
  },
  nonogramDesk: { name: 'Nonogram', effect: () => 'Pays plates' },
  nonogramYield: { name: 'Finer print', effect: multiplies('plates') },
  nonogramCrew: { name: 'Hire a bot', effect: crew },
  nonogramPace: { name: 'Quicker bots', effect: pace },
  nonogramLogic: {
    name: 'Teach drawing',
    effect: levels(
      'Bots go where something has changed',
      'Bots start where clues tell the most',
      'Bots paint two squares with each stroke',
    ),
    tip: 'Your bots just got smarter. A helping hand on your own board learns the same.',
  },
  nonogramCrosses: {
    name: 'Crosses',
    effect: () => 'Finished rows and columns cross out what is left',
    tip: 'Once all ink of a row or column is there, the rest of it gets its crosses.',
  },
  nonogramSizes: {
    name: 'Larger pictures',
    effect: levels(
      '8 × 8, with new sets to hang',
      '10 × 10, with new sets to hang',
      '15 × 15, with a new set to hang',
    ),
    tip: 'Pick the size below the board. Large pictures pay far more.',
  },
  nonogramEraser: {
    name: 'Eraser',
    effect: (_, next) => `Forgives ${next === 1 ? 'a mistake' : `${next} mistakes`} a picture`,
    tip: 'Your first mistakes on every picture don’t count.',
  },
  nonogramLines: {
    name: 'Fine lines',
    effect: () => 'Every finished row and column pays at once',
    tip: 'Finish several with one square. That pays far more than one by one.',
  },
  nonogramRunning: {
    name: 'Running ink',
    effect: () => 'Ink runs on to whatever follows from it',
    tip: 'A square now paints whatever is certain in its row and column.',
  },
  nonogramStart: {
    name: 'Head start',
    effect: (_, next) =>
      next === 1
        ? 'One line is painted from the start'
        : `${next} lines are painted from the start`,
    tip: 'Each picture begins with some rows or columns done.',
  },
  nonogramRoller: {
    name: 'Ink roller',
    effect: (_, next) => `Paints a whole line, ${repeats(next)} a picture`,
    tip: 'Pick Roller, then the clue of a row or column.',
    key: 'R',
  },
  nonogramHelper: {
    name: 'Helping hand',
    effect: (_, next) => `Paints squares for you, ${every(next)}`,
    tip: 'It works on your picture while this page is open, wherever the clues allow it.',
  },
  nonogramNext: {
    name: 'Endless pictures',
    effect: () => 'Your helper starts the next picture',
    tip: 'Your helper now goes from picture to picture.',
  },
  mainStrength: {
    name: 'Water power',
    effect: (now, next) => `+${times(now * 100)}% → +${times(next * 100)}% for each bot upstream`,
  },
}

/** Sizes of Sudoku grids. */
const grids = { small: '4 × 4', medium: '6 × 6', large: '9 × 9' }

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: 'Streak', about: 'Each win in a row adds 5% for you, up to ×2.' },
  rested: { name: 'Rested focus', about: 'A night off charges an hour of ×4 for your boards.' },
  nerve: {
    name: 'Nerve',
    about: 'A mine takes only half the haul. Wins count twice for the streak.',
  },
  secondNature: {
    name: 'Second nature',
    about: 'Fuses, hammers, brakes and the like work once more on each board.',
  },
  virtuoso: { name: 'Virtuoso', about: 'Your streak goes on up to ×3.' },
  momentum: { name: 'Momentum', about: 'Left alone, bots work up to ×9 within 4 hours.' },
  nightShift: { name: 'Night shift', about: 'Bots work twice as long while you’re away.' },
  veterans: { name: 'Veterans', about: 'Start with every game open and two bots in each.' },
  foreman: { name: 'Foreman', about: 'Buys upgrades by itself while they cost little.' },
  longHaul: { name: 'Long haul', about: 'Momentum goes on up to ×13 within a day.' },
  apprentices: {
    name: 'Apprentices',
    about: 'Your win makes that game’s bots earn ×2.5 for an hour.',
  },
  sharedNotes: { name: 'Shared notes', about: 'Your win also pays a minute of that game’s bots.' },
  rounds: { name: 'Rounds', about: 'Switch games, and your boards pay ×2 until you win.' },
  openLessons: { name: 'Open lessons', about: 'Your win trains the bots of every game.' },
  duet: { name: 'Duet', about: 'Your helpers earn full pay when they play alone.' },
}

const games: Record<GameId, string> = {
  mines: 'Minesweeper',
  merge: '2048',
  tower: 'Hanoi',
  snake: 'Snake',
  sudoku: 'Sudoku',
  pipes: 'Pipes',
  nonogram: 'Nonogram',
}

/** What to press, and what it does. */
type Control = [press: string, does: string]

interface HowTo {
  /** Captions for three pictures. */
  cards: [string, string, string]
  mouse: Control[]
  keys: Control[]
  touch: Control[]
}

/** All wording outside themes. Another language is another file of this shape. */
export const en = {
  title: 'Back Page',
  pages: 'Pages',
  loading: 'Opening your puzzles…',
  notSaving:
    'This browser window isn’t letting the game save. Your progress will be lost when you close it.',
  elsewhere: {
    heading: 'Already open in another tab',
    body: 'Only one tab can play at a time, so that your progress stays in step.',
    action: 'Play here instead',
  },
  unreadable: {
    heading: 'Your save couldn’t be opened',
    body: (reason: string) =>
      `The game reports: ${reason}. Nothing has been changed. Copy the save if you want to keep it, because a new game will replace it.`,
    copy: 'Copy the save',
    startOver: 'Start a new game',
  },
  crashed: {
    heading: 'The game stopped working',
    body: 'Your progress is saved up to the last move. Reload to carry on.',
    action: 'Reload',
  },
  missing: {
    heading: 'This page didn’t arrive',
    body: 'Your progress is saved. Check your connection, then reload.',
    action: 'Reload',
  },
  save: {
    open: 'Backup',
    heading: 'Your save',
    about:
      'The game saves itself in this browser after every move. Copy the save to keep a backup or to carry on in another browser.',
    copy: 'Copy save',
    paste: 'Paste a save here',
    load: 'Replace my game with this',
    refused: (reason: string) => `Nothing was replaced: ${reason}.`,
    startOver: 'Start over…',
    confirm: 'Erase everything and start over',
    close: 'Close',
  },
  games,
  discard: {
    question: 'Discard this unfinished board?',
    confirm: 'Discard it',
    cancel: 'Keep playing',
  },
  stock: {
    ore: 'Ore',
    alloy: 'Alloy',
    hours: 'Hours',
    charge: 'Charge',
    insight: 'Insight',
    flow: 'Flow',
    plates: 'Plates',
  },
  rate: (each: number) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    tools: 'Tools',
    numbers: 'Upgrades',
    owned: 'In use',
    more: (tools: number) => `Show ${tools} more`,
    /** Marks a tool that an earlier edition had, and which is cheap now. */
    again: 'Bring back',
    free: 'Free',
    upgrades,
    level: (level: number, highest: number | null) =>
      highest === null || highest > 6 ? `Level ${level}` : `${level} of ${highest}`,
    soon: (seconds: number) => `in ${duration(seconds)}`,
    queue: {
      heading: 'Shopping list',
      remove: (name: string, game: string) => `Take off the list: ${name}, ${game}`,
      /** Tools are bought once, numbers again and again. */
      listed: (tool: boolean) => (tool ? 'Listed' : 'Keeps buying'),
    },
  },
  bots: {
    heading: (bots: number) => (bots === 1 ? 'Your bot' : `Your ${bots} bots`),
    waiting: 'Waiting for ore',
    plots: 'Boards for bots',
    merging: 'Ore for new boards',
    mergingOptions: { yes: 'Bots may use it', no: 'Save it' },
    momentum: (multiplier: number) => `Momentum ×${times(multiplier)}`,
    example: (multiplier: number) => `Learnt from your tools ×${times(multiplier)}`,
    main: (multiplier: number) => `The main ×${times(multiplier)}`,
    trained: (seconds: number) => `Trained by you for ${duration(seconds)}`,
  },
  howTo: {
    open: 'How to play',
    close: 'Let’s play',
    mines: {
      cards: [
        'Dig every square that hides no mine.',
        'A number counts the mines around it.',
        'Flag the mines you find. You never have to guess.',
      ],
      mouse: [
        ['Click', 'dig'],
        ['Right-click', 'flag'],
      ],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'dig'],
        ['F', 'flag'],
        ['N', 'new board'],
      ],
      touch: [
        ['Tap', 'dig'],
        ['Hold', 'flag'],
      ],
    },
    merge: {
      cards: [
        'Slide all the tiles at once.',
        'Two equal tiles merge into one.',
        'Every merge pays alloy. High tiles pay far more.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'slide'],
        ['N', 'new board'],
      ],
      touch: [['Swipe', 'slide']],
    },
    tower: {
      cards: [
        'Bring the whole tower to the last peg.',
        'One disk at a time, never on a smaller one.',
        'The fewer the moves, the better the pay.',
      ],
      mouse: [['Click', 'lift, then drop']],
      keys: [
        ['1 2 3', 'the same, by peg'],
        ['N', 'new tower'],
      ],
      touch: [['Tap', 'lift, then drop']],
    },
    snake: {
      cards: [
        'Steer to the food. You set off with your first turn.',
        'Every bite makes you longer, and the next one pays more.',
        'Walls and your own tail end the run. What you earned is yours.',
      ],
      mouse: [],
      keys: [
        ['←↑↓→', 'steer'],
        ['Space', 'pause'],
        ['N', 'new run'],
      ],
      touch: [
        ['Swipe', 'steer'],
        ['Tap', 'pause'],
      ],
    },
    sudoku: {
      cards: [
        'Every row and every column holds each digit once.',
        'So does every box.',
        'Three wrong digits end the grid. You never have to guess.',
      ],
      mouse: [['Click', 'pick a cell']],
      keys: [
        ['←↑↓→', 'move'],
        ['1 – 9', 'write'],
        ['N', 'new grid'],
      ],
      touch: [['Tap', 'pick a cell, then a digit']],
    },
    pipes: {
      cards: [
        'Turn the tiles until water reaches them all.',
        'No pipe leads off the board, so the edges are a good start.',
        'The fewer the turns, the better the pay.',
      ],
      mouse: [['Click', 'turn a tile']],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'turn'],
        ['N', 'new board'],
      ],
      touch: [['Tap', 'turn a tile']],
    },
    nonogram: {
      cards: [
        'The numbers are the blocks of ink in each row and column, in order.',
        'Between two blocks there is at least one gap.',
        'Three wrong squares end the picture. You never have to guess.',
      ],
      mouse: [
        ['Click', 'paint'],
        ['Right-click', 'cross out'],
      ],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'paint'],
        ['X', 'cross out'],
        ['N', 'new picture'],
      ],
      touch: [
        ['Tap', 'paint'],
        ['Hold', 'cross out'],
      ],
    },
  } satisfies { open: string; close: string } & Record<GameId, HowTo>,
  tip: { close: 'Got it' },
  helper: 'Helping hand',
  power: {
    plugHand: 'Plug in my boards',
    plugCrew: 'Plug in these bots',
    hand: (voltage: number, takes: number) =>
      `Pay ×${times(voltage)}, for ${takes * 100}% of your snakes’ charge`,
    crew: (voltage: number, takes: number) =>
      `Speed ×${times(voltage)}, for ${takes * 100}% of your snakes’ charge`,
    surge: (pay: number) => `Surge ×${times(pay)}`,
    forCharge: 'for charge',
    left: (seconds: number) => `${duration(seconds)} left`,
    length: (seconds: number) => (seconds < 60 ? `${seconds} s` : `${seconds / 60} min`),
    price,
    charge: ' charge',
  },
  gained: (name: string, value: number) => `+${amount(value)} ${name}`,
  /** Small notes on what is at work. Each opens a line that explains it. */
  chips: {
    pay: (by: number) => ({
      label: `Pay ×${times(by)}`,
      about: 'What your own boards pay. It grows with your upgrades and with your bots.',
    }),
    streak: (wins: number) => ({
      label: `Streak ${wins}`,
      about: 'Wins in a row. Each adds 5% to your boards. A mine halves it.',
    }),
    focus: (seconds: number) => ({
      label: `Focus ${duration(seconds)}`,
      about: 'You are well rested. Your boards pay ×4 for this long.',
    }),
    eraser: (erasers: number) => ({
      label: erasers === 1 ? '1 eraser' : `${erasers} erasers`,
      about: 'A mistake on this board doesn’t count, as often as this.',
    }),
    fuse: (fuses: number) => ({
      label: fuses === 1 ? '1 fuse' : `${fuses} fuses`,
      about: 'A mine you hit on this board turns into a flag.',
    }),
    combo: (by: number) => ({
      label: `Combo ×${times(by)}`,
      about: 'Slides that merge raise it, up to ×3. A slide without a merge halves it.',
    }),
    rescue: (rescues: number) => ({
      label: rescues === 1 ? '1 second wind' : `${rescues} second winds`,
      about: 'When this board is stuck, its smaller tiles vanish and you play on.',
    }),
    flawless: (by: number) => ({
      label: `Flawless ×${times(by)}`,
      about: 'Perfect towers in a row pay more, up to ×3. A wasted move resets it.',
    }),
    easel: {
      label: 'For the gallery',
      about: 'Finish this picture, and it hangs in the gallery for good.',
    },
    patches: (tiles: number) => ({
      label: tiles === 1 ? '1 patch' : `${tiles} patches`,
      about: 'As many tiles may stay dry on every board.',
    }),
    solved: (boards: number) => ({
      label: `${count(boards)} solved`,
      about: 'Boards you have finished yourself, in all editions.',
    }),
    best: (tile: number) => ({
      label: `Best ${tile}`,
      about: 'The highest tile you have ever made.',
    }),
    longest: (bites: number) => ({
      label: `Best ${bites}`,
      about: 'The most bites you have ever had in one run.',
    }),
    brakes: (stops: number) => ({
      label: stops === 1 ? '1 stop' : `${stops} stops`,
      about: 'Your snake stops just before a crash, as often as this in this run.',
    }),
    skins: (skins: number) => ({
      label: skins === 1 ? '1 spare skin' : `${skins} spare skins`,
      about: 'A crash costs half the tail instead of the run.',
    }),
  },
  away: {
    heading: 'While you were away',
    about: (seconds: number, worked: number) =>
      worked < seconds
        ? `You were gone for ${duration(seconds)}. Your bots worked for ${duration(worked)} of it.`
        : `You were gone for ${duration(seconds)}, and your bots worked all the while.`,
    bought: 'Bought for you',
    item: (name: string, times: number) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Carry on',
  },
  progress: {
    acclaim: (points: number, pay: number) =>
      points === 0
        ? 'You have no acclaim yet.'
        : `Acclaim: ${count(points)}. Everything pays ×${times(pay)}.`,
    about: 'Start afresh to turn all you have earned into acclaim, and spend it on talents.',
    next: 'Progress to the next point',
    opening: (game: string, at: number) => `${game} opens at ${count(at)} acclaim.`,
    gain: (points: number) => (points === 1 ? '1 point ready' : `${count(points)} points ready`),
    question: (points: number) =>
      `Start afresh for ${count(points)} acclaim? Your stock, upgrades and bots go. Tools you had come back for a fraction of the price.`,
    coming: 'New next time',
    cancel: 'Not yet',
    talents: 'Talents',
    unspent: (points: number) =>
      points === 1 ? '1 point to spend' : `${count(points)} points to spend`,
    price: (points: number) => `${count(points)} acclaim`,
    known: 'Learnt',
    forget: 'Unlearn everything',
    branches: [
      { name: 'Hand', about: 'For playing yourself' },
      { name: 'Machine', about: 'For letting it run' },
      { name: 'Binding', about: 'For a bit of both' },
    ],
    talent: talents,
  },
  merge: {
    heading: (number: number) => `2048 No. ${number}`,
    highest: (tile: number) => `Highest tile: ${tile}`,
    stuck: 'No moves left.',
    newBoard: (ore: number) => `New board for ${price(ore)} ore`,
    undo: (left: number) => `Undo (${left})`,
    hammer: (left: number) => `Hammer (${left})`,
    smash: 'Pick a tile to smash.',
    tile: (value: string) => `Smash the ${value}`,
    wild: 'star',
    slide: { left: 'Slide left', up: 'Slide up', down: 'Slide down', right: 'Slide right' },
    board: '2048 board',
    row: (row: number, cells: string[]) => `Row ${row}: ${cells.join(', ')}`,
    empty: 'empty',
  },
  tower: {
    heading: (number: number) => `Tower of Hanoi No. ${number}`,
    playing: (moves: number, fewest: number) => `${count(moves)} of ${count(fewest)} moves`,
    done: (moves: number, fewest: number) =>
      moves < fewest
        ? `Done in ${moves}, fewer than the fewest!`
        : moves === fewest
          ? `Perfect: done in ${moves} moves`
          : `Done in ${moves} moves. Perfect is ${fewest}.`,
    stamp: 'Moved',
    newTower: 'New tower',
    disks: (height: number) => `${height} disks`,
    fewer: 'Fewer disks',
    more: 'More disks',
    undo: 'Undo',
    loose: (left: number) => (left === 1 ? '1 rule to bend' : `${left} rules to bend`),
    board: 'Tower of Hanoi',
    peg: (number: number, disks: number[], lifted: boolean) =>
      `Peg ${number}, ${disks.length === 0 ? 'empty' : `disks ${disks.join(', ')} from the bottom`}${lifted ? ', top disk lifted' : ''}`,
    hint: { from: ', lift here next', to: ', drop here next' },
  },
  mines: {
    heading: (number: number) => `Minesweeper No. ${number}`,
    haul: (ore: number) => `Haul: ${amount(ore)} ore`,
    bank: (ore: number) => `Bank ${amount(ore)} ore`,
    next: (bonus: number) => `Next board pays ×${times(bonus)}`,
    fresh: 'Dig anywhere. The first dig is safe.',
    playing: (left: number) =>
      left === 1
        ? '1 mine left to flag'
        : left >= 0
          ? `${left} mines left to flag`
          : 'Too many flags',
    won: 'Solved!',
    lost: 'That was a mine.',
    stamp: 'Solved',
    size: 'Board size',
    sizes: {
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
      huge: 'Huge',
      expert: 'Expert',
    },
    density: 'Mines',
    densities: { few: 'Few', usual: 'Usual', many: 'Many' },
    choice: (name: string, pay: number) => (pay === 1 ? name : `${name} ×${times(pay)}`),
    tool: 'Tool',
    tools: { dig: 'Dig', flag: 'Flag' },
    blast: (left: number) => `Blast (${left})`,
    newBoard: 'New board',
    board: (width: number, height: number) => `Minesweeper board, ${width} by ${height}`,
    square: (row: number, column: number, contents: string) =>
      `Row ${row}, column ${column}, ${contents}`,
    contents: {
      covered: 'covered',
      glitter: 'covered and glittering',
      flag: 'flagged',
      mine: 'mine',
      exploded: 'the mine you dug',
      wrongFlag: 'flagged by mistake',
      open: (near: number) => (near === 0 ? 'clear' : `${near}`),
    },
  },
  snake: {
    heading: (number: number) => `Snake No. ${number}`,
    fresh: 'Pick a direction to set off.',
    bites: (bites: number) => (bites === 1 ? '1 bite' : `${count(bites)} bites`),
    paused: 'Paused. Any turn goes on.',
    braked: 'Phew! Pick a way out.',
    shed: 'That cost half your tail. Go on!',
    crashed: (bites: number) => `Ouch! That was ${bites === 1 ? '1 bite' : `${bites} bites`}.`,
    full: 'You filled the whole court!',
    stamp: 'Full',
    speed: 'Speed, and what bites pay',
    speeds: {
      own: 'My pace',
      slow: 'Slow',
      normal: 'Normal',
      fast: 'Fast',
      frantic: 'Frantic',
    },
    choice: (speed: string, pay: number) => `${speed} ×${times(pay)}`,
    newRun: 'New run',
    pause: 'Pause',
    turn: { left: 'Turn left', up: 'Turn up', down: 'Turn down', right: 'Turn right' },
    headings: { left: 'left', up: 'up', down: 'down', right: 'right' },
    court: (side: number) => `Snake court, ${side} by ${side}`,
    place: (row: number, column: number) => `row ${row}, column ${column}`,
    situation: (head: string, heading: string, food: string[]) =>
      `Head at ${head}, going ${heading}. Food at ${food.join(' and at ')}.`,
  },
  sudoku: {
    heading: (number: number) => `Sudoku No. ${number}`,
    playing: (empty: number) => (empty === 1 ? '1 cell left' : `${empty} cells left`),
    slips: (slips: number, most: number) => `${slips} of ${most} mistakes`,
    won: 'Solved!',
    lost: 'Three mistakes. What you wrote still pays a little.',
    stamp: 'Solved',
    newGrid: 'New grid',
    size: 'Grid size',
    sizes: grids,
    grade: 'Grade',
    grades: ['Easy', 'Tricky', 'Hard', 'Fiendish'],
    choice: (grade: string, pay: number) => (pay === 1 ? grade : `${grade} ×${times(pay)}`),
    pad: 'Digits',
    mode: 'Pencil',
    modes: {
      write: 'Write',
      cross: 'Cross out',
      stamp: (left: number) => `Stamp (${left})`,
    },
    digit: (digit: number, left: number) =>
      left === 0 ? `${digit}, all done` : `${digit}, ${left} left`,
    board: (side: number) => `Sudoku grid, ${side} by ${side}`,
    cell: (row: number, column: number, contents: string) =>
      `Row ${row}, column ${column}, ${contents}`,
    contents: {
      given: (digit: number) => `${digit}, printed`,
      written: (digit: number) => `${digit}`,
      empty: 'empty',
      marks: (digits: number[]) => `empty, may be ${digits.join(', ')}`,
      wrong: (digits: number[]) => `not ${digits.join(', ')}`,
    },
  },
  pipes: {
    heading: (number: number) => `Pipes No. ${number}`,
    playing: (dry: number, turns: number, fewest: number) =>
      `${dry} to go · ${count(turns)} of ${count(fewest)} turns`,
    done: (turns: number, fewest: number) =>
      turns < fewest
        ? `Done in ${turns} turns instead of ${fewest}!`
        : turns === fewest
          ? `Perfect: done in ${turns} turns`
          : `Done in ${turns} turns. Perfect is ${fewest}.`,
    stamp: 'Flowing',
    newBoard: 'New board',
    size: 'Board size',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: 'Tool',
    tools: { right: 'Right', left: 'Left', rubber: (left: number) => `Rubber (${left})` },
    board: (width: number, height: number) => `Pipes, ${width} by ${height}`,
    sides: ['up', 'right', 'down', 'left'],
    leads: (sides: string[]) => `leads ${sides.join(', ')}`,
    rubber: 'rubber piece',
    dry: 'dry',
    wet: 'has water',
    cell: (row: number, column: number, pipe: string, state: string) =>
      `Row ${row}, column ${column}, ${pipe}, ${state}`,
  },
  nonogram: {
    heading: (number: number) => `Nonogram No. ${number}`,
    playing: (left: number) => `${left} to paint`,
    unsure: 'Some clues are missing',
    slips: (slips: number, most: number) => `${slips} of ${most} mistakes`,
    won: 'Painted!',
    lost: 'Three mistakes. What you painted still pays a little.',
    stamp: 'Printed',
    hung: 'Hung',
    newBoard: 'New picture',
    newPicture: 'Paint for the gallery',
    size: 'Picture size',
    // With thin spaces, all of them fit in one row.
    sizes: { small: '5 × 5', medium: '8 × 8', large: '10 × 10', huge: '15 × 15' },
    tool: 'Tool',
    tools: { fill: 'Paint', cross: 'Cross out', roller: (left: number) => `Roller (${left})` },
    board: (side: number) => `Nonogram, ${side} by ${side}`,
    row: 'Row',
    column: 'Column',
    clue: (name: string, line: number, blocks: number[] | null) =>
      `${name} ${line}: ${blocks === null ? 'not told' : blocks.join(', ') || 'nothing'}`,
    roll: (line: string) => `Roll over ${line}`,
    cell: (row: number, column: number, contents: string) =>
      `Row ${row}, column ${column}, ${contents}`,
    contents: {
      ink: 'painted',
      empty: 'empty',
      guess: 'crossed out by you',
      slip: 'painted by mistake',
      blank: 'open',
    },
  },
  gallery: {
    heading: 'Gallery',
    about: 'Buy a picture, then paint it or leave it to a bot. It hangs for good.',
    next: 'Next picture',
    price: (plates: number) => `${price(plates)} plates`,
    of: (set: string) => `of ${set}`,
    easel: 'On the easel',
    empty: 'Empty frame',
    needs: (size: string) => `Needs pictures of ${size}`,
    all: (rule: string) => `All six: ${rule}`,
    sets: {
      odds: {
        name: 'Odds and ends',
        effect: gains('for boards by hand'),
        all: 'mistakes don’t cut your streak.',
        pictures: ['Heart', 'House', 'Umbrella', 'Boat', 'Ghost', 'Lamp'],
      },
      garden: {
        name: 'Garden',
        effect: gains('from all bots'),
        all: 'two more bots in every crew.',
        pictures: ['Apple', 'Fir', 'Tulip', 'Butterfly', 'Cactus', 'Acorn'],
      },
      animals: {
        name: 'Animals',
        effect: gains('speed for helping hands'),
        all: 'tools that run out work once more on each board.',
        pictures: ['Cat', 'Rabbit', 'Duck', 'Owl', 'Frog', 'Elephant'],
      },
      sea: {
        name: 'Sea',
        effect: (now, next) =>
          now === 0
            ? `Bots go on for ${duration(next)} longer while you’re away`
            : `Bots go on for ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} longer while you’re away`,
        all: 'your bots never stop.',
        pictures: ['Fish', 'Whale', 'Crab', 'Octopus', 'Anchor', 'Sailing boat'],
      },
      sky: {
        name: 'Sky',
        effect: gains('from every acclaim'),
        all: 'what you earn counts twice for acclaim.',
        pictures: ['Moon', 'Sun', 'Rocket', 'Balloon', 'Rain', 'Aeroplane'],
      },
      town: {
        name: 'Town',
        effect: gains('for everything'),
        all: 'tools you had before are free.',
        pictures: ['Castle', 'Lighthouse', 'Train', 'Windmill', 'Coffee', 'Clock'],
      },
    } satisfies Record<Set, { name: string; effect: Effect; all: string; pictures: string[] }>,
  },
  main: {
    heading: 'The main',
    about: (strength: number) =>
      `Each bot upstream adds ${times(strength * 100)}% to the games after it.`,
    pay: (pay: number) => `Pay ×${times(pay)}`,
    upstream: (bots: number) => (bots === 1 ? '1 bot upstream' : `${bots} bots upstream`),
    up: (game: string) => `Move ${game} upstream`,
    down: (game: string) => `Move ${game} downstream`,
    off: (game: string) => `Take ${game} off the main`,
    connect: 'Connect',
  },
  research: {
    heading: 'Research',
    about: 'Insight spent here helps every game.',
    branches: [
      { name: 'Techniques', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'Hands', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'Works', upgrades: ['studyOffices', 'studyShifts'] },
      { name: 'Theory', upgrades: ['studyReviews'] },
    ] as { name: string; upgrades: Upgrade[] }[],
    done: 'Done',
    after: (name: string) => `After ${name}`,
  },
  copied: 'Copied',
  copyFailed: 'The browser blocked copying',
}

export type Text = typeof en
