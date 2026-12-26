import type { GameId, Talent, Upgrade } from '../engine/protocol'
import { amount, count, duration, price, times } from './format'

/** What an upgrade does, given what it is worth now and at the next level. */
type Effect = (now: number, next: number) => string

const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`
const crew: Effect = (now, next) =>
  now === 0 ? 'It works on its own, all the time' : `${now} → ${next} bots`
const pace: Effect = (now, next) => `${times(now)} → ${times(next)} moves a second for each bot`
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''

const upgrades: Record<Upgrade, { name: string; effect: Effect }> = {
  minesYield: { name: 'Richer ground', effect: multiplies('ore') },
  minesCrew: {
    name: 'Hire a bot',
    effect: (now, next) => (now === 0 ? 'It clicks at random and is rather bad' : crew(now, next)),
  },
  minesPace: { name: 'Quicker digging', effect: pace },
  minesLogic: {
    name: 'Teach logic',
    effect: levels(
      'Bots learn to read a number',
      'Bots learn to compare two numbers',
      'Bots learn to weigh the odds when they must guess',
    ),
  },
  minesPlots: {
    name: 'Larger boards for bots',
    effect: levels('Medium boards pay more for each square', 'Large boards pay the most'),
  },
  mergeDesk: { name: 'Open 2048', effect: () => 'Merges ore into alloy, which makes bots smarter' },
  mergeYield: {
    name: 'Better moulds',
    effect: (now, next) => `${multiplies('alloy')(now, next)}, for a little more ore`,
  },
  mergeCrew: { name: 'Hire a bot', effect: crew },
  mergePace: { name: 'Quicker merging', effect: pace },
  mergeLogic: {
    name: 'Teach strategy',
    effect: levels(
      'Bots learn to push tiles into a corner',
      'Bots learn to try each move first',
      'Bots learn to plan for the next tile',
      'Bots learn to look further ahead when it gets crowded',
    ),
  },
  mergeGrid: { name: 'A 5 × 5 board', effect: () => 'Room for far higher tiles, for more ore' },
  towerDesk: {
    name: 'Open the Tower of Hanoi',
    effect: () => 'Earns hours, which buy time for every bot',
  },
  towerCrew: { name: 'Hire a bot', effect: crew },
  towerPace: { name: 'Quicker hands', effect: pace },
  towerDisks: { name: 'Taller towers', effect: (now, next) => `${now} → ${next} disks` },
  towerPeg: { name: 'A fourth peg', effect: () => '10 disks take 49 moves instead of 1,023' },
  nights: {
    name: 'Longer nights',
    effect: (now, next) => `Bots work ${now} → ${next} hours while you are away`,
  },
  overtime: { name: 'Overtime', effect: multiplies('speed for every bot') },
  calendar: { name: 'Calendar', effect: multiplies('for everything') },
}

const talents: Record<Talent, { name: string; about: string }> = {
  streak: {
    name: 'Streak',
    about: 'Each win in a row adds 10% to boards you solve, up to 200%. A mine halves it.',
  },
  rested: {
    name: 'Rested focus',
    about: 'Eight hours without playing charge one hour in which your boards pay ×4.',
  },
  nerve: {
    name: 'Nerve',
    about: 'A mine costs only half the haul, and every win counts twice for your streak.',
  },
  momentum: {
    name: 'Momentum',
    about: 'Bots earn more the longer they run, up to ×5 after 8 hours. Playing only pauses it.',
  },
  nightShift: { name: 'Night shift', about: 'Bots work twice as long while you are away.' },
  veterans: {
    name: 'Veterans',
    about: 'Every edition begins with all games open and two bots in each.',
  },
  apprentices: {
    name: 'Apprentices',
    about: 'A board you solve doubles what that game’s bots earn for an hour. Up to 8 hours.',
  },
  sharedNotes: {
    name: 'Shared notes',
    about: 'A board you solve also pays what that game’s bots earn in a minute.',
  },
  rounds: {
    name: 'Rounds',
    about: 'Your boards pay double until your first win after switching games.',
  },
}

const games: Record<GameId, string> = {
  mines: 'Minesweeper',
  merge: '2048',
  tower: 'Hanoi',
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
  stock: { ore: 'Ore', alloy: 'Alloy', hours: 'Hours' },
  rate: (each: number) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    heading: 'Upgrades',
    upgrades,
    level: (level: number, highest: number | null) =>
      highest === null ? `Level ${level}` : `${level} of ${highest}`,
    soon: (seconds: number) => `in ${duration(seconds)}`,
    finished: (names: string[]) => `Finished: ${names.join(', ')}`,
  },
  bots: {
    heading: (bots: number) => (bots === 1 ? 'Your bot' : `Your ${bots} bots`),
    waiting: 'Waiting for ore',
    plots: 'Boards for bots',
    merging: 'Ore for new boards',
    mergingOptions: { yes: 'Bots may use it', no: 'Save it' },
    momentum: (multiplier: number) => `Momentum ×${times(multiplier)}`,
    trained: (seconds: number) => `Trained by you for ${duration(seconds)}`,
  },
  hand: {
    pay: (by: number) => `Boards you solve pay ×${times(by)}.`,
    help: 'Your bots lend a hand, so hiring and speeding them up raises this too.',
    streak: (wins: number) => (wins === 1 ? 'Streak: 1 win' : `Streak: ${wins} wins`),
    focus: (seconds: number) => `Rested focus: ${duration(seconds)} left`,
  },
  away: {
    heading: 'While you were away',
    about: (seconds: number, worked: number) =>
      worked < seconds
        ? `You were gone for ${duration(seconds)}. Your bots worked for ${duration(worked)} of it.`
        : `You were gone for ${duration(seconds)}, and your bots worked all the while.`,
    close: 'Carry on',
  },
  progress: {
    acclaim: (points: number, pay: number) =>
      points === 0
        ? 'You have no acclaim yet.'
        : `Acclaim: ${count(points)}. Everything pays ×${times(pay)}.`,
    about:
      'Everything you ever earn builds towards acclaim. Start afresh to collect it, then spend it on talents.',
    next: 'Progress to the next point',
    gain: (points: number) => (points === 1 ? '1 point ready' : `${count(points)} points ready`),
    question: (points: number) =>
      `Start afresh for ${count(points)} acclaim? You give up your stock, upgrades and bots. You keep your talents, acclaim and records.`,
    cancel: 'Not yet',
    talents: 'Talents',
    unspent: (points: number) =>
      points === 1 ? '1 point to spend' : `${count(points)} points to spend`,
    price: (points: number) => `${points} acclaim`,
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
    rules:
      'Slide the tiles. Equal tiles merge and pay alloy at once, and each higher tile pays three times as much.',
    highest: (tile: number) => `Highest tile: ${tile}`,
    stuck: 'No moves left.',
    best: (tile: number) => `Your best tile is ${tile}`,
    newBoard: (ore: number) => `New board for ${price(ore)} ore`,
    help: {
      mouse: 'Use the arrow keys, or W A S D. N starts a new board.',
      touch: 'Swipe on the board, or use the arrows below it.',
    },
    slide: { left: 'Slide left', up: 'Slide up', down: 'Slide down', right: 'Slide right' },
    board: '2048 board',
    row: (row: number, cells: string[]) => `Row ${row}: ${cells.join(', ')}`,
    empty: 'empty',
  },
  tower: {
    heading: (number: number) => `Tower of Hanoi No. ${number}`,
    rules:
      'Bring the whole tower to the last peg. Carry one disk at a time, and never put a disk on a smaller one. The fewer the moves, the better the pay.',
    playing: (moves: number, fewest: number) =>
      `${moves === 1 ? '1 move' : `${moves} moves`} so far. It can be done in ${fewest}.`,
    done: (moves: number, fewest: number) =>
      moves === fewest
        ? `Done in ${moves} moves. It can’t be done in fewer.`
        : `Done in ${moves} moves. The fewest is ${fewest}.`,
    solved: (towers: number) => (towers === 1 ? '1 tower moved' : `${towers} towers moved`),
    stamp: 'Moved',
    newTower: 'New tower',
    disks: (height: number) => `${height} disks`,
    fewer: 'Fewer disks',
    more: 'More disks',
    help: {
      mouse:
        'Click a peg to lift its top disk, then a peg to put it on. The keys 1, 2, 3 and 4 do the same.',
      touch: 'Tap a peg to lift its top disk, then a peg to put it on.',
    },
    board: 'Tower of Hanoi',
    peg: (number: number, disks: number[], lifted: boolean) =>
      `Peg ${number}, ${disks.length === 0 ? 'empty' : `disks ${disks.join(', ')} from the bottom`}${lifted ? ', top disk lifted' : ''}`,
  },
  mines: {
    heading: (number: number) => `Minesweeper No. ${number}`,
    rules:
      'Dig every square that has no mine. A number tells you how many mines touch that square. You never have to guess.',
    haul: (ore: number) => `Haul: ${amount(ore)} ore`,
    risk: 'Bank it, or risk it: each board in a chain pays more, but a mine costs the whole haul.',
    bank: (ore: number) => `Bank ${amount(ore)} ore`,
    next: (bonus: number) => `Next board pays ×${times(bonus)}`,
    fresh: 'Dig anywhere to begin. The first dig is always safe.',
    playing: (left: number) =>
      left === 1
        ? '1 mine left to flag'
        : left >= 0
          ? `${left} mines left to flag`
          : 'Too many flags',
    won: 'Every safe square is dug.',
    lost: 'That was a mine.',
    solved: (boards: number) => (boards === 1 ? '1 board solved' : `${boards} boards solved`),
    stamp: 'Solved',
    size: 'Board size',
    sizes: { small: 'Small', medium: 'Medium', large: 'Large' },
    tool: 'Tool',
    tools: { dig: 'Dig', flag: 'Flag' },
    newBoard: 'New board',
    help: {
      mouse: 'Right-click to flag. Click a number to dig around it once its mines are flagged.',
      touch: 'Hold to flag. Tap a number to dig around it once its mines are flagged.',
      keyboard: 'Arrow keys move, Enter digs, F flags and N starts a new board.',
    },
    board: (width: number, height: number) => `Minesweeper board, ${width} by ${height}`,
    square: (row: number, column: number, contents: string) =>
      `Row ${row}, column ${column}, ${contents}`,
    contents: {
      covered: 'covered',
      flag: 'flagged',
      mine: 'mine',
      exploded: 'the mine you dug',
      wrongFlag: 'flagged by mistake',
      open: (near: number) => (near === 0 ? 'clear' : `${near}`),
    },
  },
  copied: 'Copied',
  copyFailed: 'The browser blocked copying',
}

export type Text = typeof en
