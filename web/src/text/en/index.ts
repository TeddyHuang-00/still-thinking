import type { Play } from '../../engine/games'
import type { GameId, SaveProblem, Upgrade } from '../../engine/protocol'
import { amount, count, duration, english, price, times } from '../format'

/** What the next level does, given what the upgrade is worth now and then. */
export type Effect = (now: number, next: number) => string

export interface Sold {
  name: string
  /** A few words for the shop. */
  effect: Effect
  /** How to use it, shown beside the board after buying. Only for tools. */
  tip?: string | ((at: string) => string)
}

export type Upgrades = Record<Upgrade, Sold>

export const multiplies =
  (what: string): Effect =>
  (now, next) =>
    `×${times(now)} → ×${times(next)} ${what}`

/** What halves a streak, in the games where something does. */
const halves: Partial<Record<GameId, string>> = {
  mines: 'Losing the board blows half of it sky-high.',
  sudoku: 'A failed grid halves it, quietly.',
  nonogram: 'A failed picture halves it. Everyone’s a critic.',
}

const games: Record<Play, string> = {
  mines: 'Minesweeper',
  merge: '2048',
  tower: 'Hanoi',
  snake: 'Snake',
  sudoku: 'Sudoku',
  pipes: 'Pipes',
  nonogram: 'Nonogram',
  arrows: 'Arrows',
  password: 'Password',
  reversi: 'Reversi',
  life: 'Life',
}

/** Where each game is played, as far as anybody can tell. */
const places: Record<Play, string> = {
  mines: 'Quarry',
  merge: 'Refinery',
  tower: 'Fab',
  snake: 'Power plant',
  sudoku: 'Library',
  pipes: 'Switchboard',
  nonogram: 'Darkroom',
  arrows: 'Control room',
  password: 'Archive',
  reversi: 'Arena',
  life: 'Greenhouse',
}

/** Why a save can't be opened. */
export const problems: Record<SaveProblem, string> = {
  unavailable: 'the save update couldn’t load. Please check your connection and try again',
  notASave: 'this text isn’t a save',
  damaged: 'the save is damaged',
  tooOld: 'the save is too old for this version of the game',
  storage: 'the browser couldn’t update the backup settings. Check your storage and try again',
  tooNew: 'the save comes from a newer version of the game',
}

/** What to press, and what it does. */
export type Control = [press: string, does: string]

export interface HowTo {
  /** Captions for three pictures. */
  cards: [string, string, string | ((goal: number) => string)]
  mouse: Control[]
  keys: Control[]
  touch: Control[]
}

/** All wording outside themes. Another language is another file of this shape. */
const words = {
  /** How numbers and times are written. */
  style: english,
  title: 'Still Thinking',
  /** What it is, for tabs and search results. */
  kind: 'idle puzzle game',
  /** Two lines for the picture that other sites show. */
  about: ['AI still thinking?', 'Solve a puzzle. Put your agents to work.'],
  records: 'Log',
  pages: 'Pages',
  loading: 'Thinking…',
  notSaving:
    'This browser can’t save right now. Download a copy from the Save menu before closing the game.',
  elsewhere: {
    heading: 'Already open in another tab',
    body: 'Only one tab can play at a time, so that your progress stays in step.',
    action: 'Play here instead',
  },
  unreadable: {
    confirm: 'Replace this save',
    heading: 'Your save couldn’t be opened',
    body: (problem: SaveProblem) =>
      `It seems that ${problems[problem]}. Nothing has been changed. Copy the save if you want to keep it, because a new game will replace it.`,
    copy: 'Copy the save',
    startOver: 'Start a new game',
  },
  crashed: {
    heading: 'The game stopped working',
    body: 'Reload to resume from your last successful save. Recent moves may be missing.',
    action: 'Reload',
  },
  missing: {
    retry: 'Try again',
    heading: 'This page didn’t arrive',
    body: 'Check your connection and try again.',
    action: 'Reload',
  },
  /** For those who keep the game open for days. */
  update: {
    heading: 'New version',
    body: 'There is a newer version of the game. Your progress comes along.',
    action: 'Refresh',
    later: 'Later',
  },
  menu: {
    /** For problems, and for better words. */
    report: 'Feedback',
    open: 'Menu',
    close: 'Close',
    language: 'Language',
    mute: 'Turn sound off',
    unmute: 'Turn sound on',
    /** How the copy in a file of the player's is doing. */
    copied: (file: string, at: string) => `Copied to ${file} at ${at}`,
    notCopied: (file: string) => `Not copied to ${file}`,
  },
  /** While the parts of a theme are on their way. */
  fetching: {
    theme: 'Fetching the theme',
    failed: 'The theme didn’t arrive. Are you offline?',
  },
  games,
  place: (game: Play, number: number) => `${places[game]} #${number}`,
  /** Leads up to a sentence about something. */
  lead: (name: string) => `${name}. `,
  /** A name in the middle of a line. Some languages inflect it after a price. */
  within: (name: string, _cost?: number) => name.toLowerCase(),
  discard: {
    question: 'Discard this unfinished board?',
    confirm: 'Discard it',
    cancel: 'Keep playing',
  },
  /** For the size of a board, while the last one isn't over */
  next: { board: (label: string) => `Next: ${label}`, now: 'Now?' },
  stock: {
    ore: 'Sand',
    alloy: 'Silicon',
    hours: 'Chips',
    charge: 'Charge',
    insight: 'Tokens',
    flow: 'Bandwidth',
    plates: 'Pixels',
    signals: 'Signals',
  },
  rate: (each: number) => (each === 0 ? '' : `${each > 0 ? '+' : '−'}${amount(Math.abs(each))}/s`),
  amount,
  price,
  shop: {
    see: (name: string) => `See first upgrade · ${name}`,
    quartz: 'Fancy sand!',
    tools: 'Tools',
    numbers: 'Upgrades',
    owned: 'In use',
    more: (tools: number) => `Show ${tools} more`,
    fewer: 'Show fewer tools',
    affordable: (n: number) => `${n} affordable`,
    /** Marks a tool that an earlier version had, and which is cheap now. */
    again: 'Restore',
    free: 'Free',
    level: (level: number, highest: number | null) =>
      highest === null || highest > 6 ? `Level ${level}` : `${level} of ${highest}`,
    soon: (seconds: number) => `in ${duration(seconds)}`,
    buyAll: (things: number) => `Accept all (${things})`,
    queue: {
      heading: 'Queue',
      remove: (name: string, game: string) => `Take out of the queue: ${name}, ${game}`,
      /** Tools are bought once, numbers again and again. */
      listed: (tool: boolean): string => (tool ? 'Queued' : 'Keeps buying'),
    },
  },
  bots: {
    heading: (bots: number) => (bots === 1 ? 'Your agent' : `Your ${bots} agents`),
    shift: (seconds: number | null) =>
      seconds === null ? 'No time limit' : `Up to ${duration(seconds)} while away`,
    waiting: 'Waiting for sand',
    boards: 'Playing what you play',
    merging: 'Sand for new boards',
    mergingOptions: { yes: 'Agents may use it', no: 'Save it' },
    momentum: (multiplier: number) => `Warm cache ×${times(multiplier)}`,
    example: (multiplier: number) => `Learnt from your tools ×${times(multiplier)}`,
    main: (multiplier: number) => `Pipeline ×${times(multiplier)}`,
    trained: (seconds: number) => `Trained by you for ${duration(seconds)}`,
  },
  howTo: {
    open: 'How to play',
    close: 'Let’s play',
    tools: 'Your tools',
    mines: {
      cards: [
        'Dig every safe square to win sand. Even a blown board pays for the ground you cleared.',
        'Numbers count nearby mines, diagonals included.',
        'Flags are optional. Every board can be solved without guessing.',
      ],
      mouse: [
        ['Click', 'use selected tool'],
        ['Right-click', 'flag'],
      ],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'use selected tool'],
        ['F', 'flag'],
        ['N', 'new board'],
      ],
      touch: [
        ['Tap', 'use selected tool'],
        ['Hold', 'flag in Dig mode, otherwise dig'],
      ],
    },
  } satisfies { open: string; close: string; tools: string; mines: HowTo },
  tip: {
    close: 'Got it',
    places: {
      above: 'above',
      below: 'below',
      left: 'on the left',
      right: 'on the right',
      near: 'on this page',
    },
  },
  noHelp: {
    label: 'No help',
    note: 'Only while you’re viewing this board. Switch games or leave the tab and your active helpers take over. Offline progress continues as usual.',
    off: 'Hints, special tools and safety nets are off. Starting bonuses are off from the next board.',
    tower: 'Start a fresh tower, one disk at a time. Leaving ends the solo attempt.',
    paused: 'Paused while No help is on.',
    fresh: 'Start fresh',
  },
  helper: 'Copilot',
  power: {
    plugHand: 'Plug in my boards',
    plugCrew: 'Plug in these agents',
    hand: (voltage: number, takes: number) =>
      `Pay ×${times(voltage)}, for ${takes * 100}% of your snakes’ charge`,
    crew: (voltage: number, takes: number) =>
      `Speed ×${times(voltage)}, for ${takes * 100}% of your snakes’ charge`,
    surge: (pay: number) => `Turbo ×${times(pay)}`,
    forCharge: 'for charge',
    left: (seconds: number) => `${duration(seconds)} left`,
    length: (seconds: number) => (seconds < 60 ? `${seconds} s` : `${seconds / 60} min`),
    price,
    charge: ' charge',
    /** While a skill does the plugging. */
    balanced: 'Decided by the load balancer',
  },
  gained: (name: string, value: number) => `+${amount(value)} ${name}`,
  /** Small notes on what is at work. Each opens a line that explains it. */
  chips: {
    pay: (by: number) => ({
      label: `Pay ×${times(by)}`,
      about: 'What your own boards pay. It grows with your upgrades and with your agents.',
    }),
    streak: (wins: number, risky?: GameId) => ({
      label: `Streak ${wins}`,
      about: `Each streak point adds 5% to your board pay. ${(risky && halves[risky]) ?? 'Nothing here can hurt it. Enjoy that.'}`,
    }),
    focus: (seconds: number) => ({
      label: `Fresh context ${duration(seconds)}`,
      about: 'You are well rested. Your boards pay ×4 for this long.',
    }),
    eraser: (erasers: number) => ({
      label: erasers === 1 ? '1 eraser' : `${erasers} erasers`,
      about: 'Each eraser left on this board cancels one mistake and its penalty.',
    }),
    fuse: (fuses: number) => ({
      label: fuses === 1 ? '1 fuse' : `${fuses} fuses`,
      about: 'Each fuse left on this board turns a mine you hit into a flag.',
    }),
    combo: (by: number) => ({
      label: `Combo ×${times(by)}`,
      about: 'Slides that merge raise it, up to ×3. A slide without a merge halves it.',
    }),
    rescue: (rescues: number) => ({
      label: rescues === 1 ? '1 clean-up' : `${rescues} clean-ups`,
      about:
        'Each clean-up clears small tiles when you’re stuck. It also clears your undo history.',
    }),
    stars: (highest: number) => ({
      label: `Stars up to ${highest}`,
      about:
        'Stars merge with numbers up to this one. Bigger is out of their league, and they can’t stand each other.',
    }),
    flawless: (by: number) => ({
      label: `Flawless ×${times(by)}`,
      about:
        'Match or beat the target to boost the next tower, up to ×3. Finish over target and the bonus resets.',
    }),
    twist: (name: string, about: string) => ({ label: `Bug: ${name}`, about }),
    easel: {
      label: 'A memory',
      about: 'Finish this picture, and you will remember it for good.',
    },
    patches: (tiles: number) => ({
      label: tiles === 1 ? '1 patch' : `${tiles} patches`,
      about: 'You can finish with this many dry tiles.',
    }),
    grace: (taps: number) => ({
      label: taps === 1 ? '1 soft fail' : `${taps} soft fails`,
      about: 'Blocked arrows you can still tap without breaking your chain.',
    }),
    solved: (boards: number) => ({
      label: `${count(boards)} solved`,
      about: 'Boards cleared across all versions, including clears by your copilot.',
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
      label: stops === 1 ? '1 breakpoint' : `${stops} breakpoints`,
      about: 'Stops left before a crash. You get them back each run.',
    }),
    skins: (skins: number) => ({
      label: skins === 1 ? '1 recovery' : `${skins} recoveries`,
      about:
        'Recoveries left this run. You shed enough tail to get moving again. Each bite pays the same.',
    }),
  },
  away: {
    heading: 'While you were away',
    about: (seconds: number, worked: number) =>
      worked < seconds
        ? `You were gone for ${duration(seconds)}. Your agents worked for ${duration(worked)} of it.`
        : `You were gone for ${duration(seconds)}, and your agents worked all the while.`,
    before: 'Before purchases and resets',
    spent: (sand: number) =>
      `Your agents spent ${amount(sand)} sand on 2048 boards. That’s already deducted.`,
    bought: 'Bought for you',
    versions: (versions: number) =>
      versions === 1
        ? 'A new version has started meanwhile.'
        : `${versions} new versions have started meanwhile.`,
    item: (name: string, times: number) => (times > 1 ? `${name} ×${times}` : name),
    close: 'Carry on',
  },
  mines: {
    haul: (ore: number) => `Haul: ${amount(ore)} sand`,
    bank: (ore: number) => `Bank ${amount(ore)} sand`,
    next: (bonus: number) => `Next board pays ×${times(bonus)}`,
    fresh: 'Dig anywhere. The first dig is safe.',
    playing: (safe: number, flags: number, mines: number) =>
      flags > mines
        ? `Too many flags · ${flags}/${mines}`
        : `${safe} safe left · Flags ${flags}/${mines}`,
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
      glitter: 'covered crystal',
      flag: 'flagged',
      mine: 'mine',
      exploded: 'the mine you dug',
      wrongFlag: 'flagged by mistake',
      open: (near: number) => (near === 0 ? 'clear' : `${near}`),
    },
  },
  /** Another rule for each game. */
  twists: {
    mines: {
      name: 'No bounds check',
      about: 'Opposite edges touch, and numbers count across them.',
    },
    merge: { name: 'Double click', about: 'Every slide brings two new tiles.' },
    tower: { name: 'Short cable', about: 'Disks only move to a peg next to theirs.' },
    snake: {
      name: 'Sign error',
      about:
        'After eating, the snake swaps ends if the tail has a way out. Watch for a pause if the path ahead is short.',
    },
    sudoku: { name: 'Scope creep', about: 'Both diagonals hold every digit once, too.' },
    pipes: {
      name: 'Loopback',
      about: 'Pipes wrap from left to right and back again. The top and bottom stay put.',
    },
    nonogram: {
      name: 'Missing data',
      about: 'A question mark hides a clue. Use the other clues to fill in the gaps.',
    },
    arrows: { name: 'Deadlock', about: 'Some arrows are tied in pairs and only leave together.' },
  } satisfies Record<GameId, { name: string; about: string }>,
  /** The big steps. */
  steps: {
    page: 'Training',
    /** One playthrough between two resets */
    edition: (number: number) => `Version ${number}`,
    newEdition: 'Train a new version',
    /** Many of them, up to the big reset */
    volume: (number: number) => `Generation ${number}`,
    newVolume: (number: number) => `Hand over to Generation ${number}`,
  },
  copied: 'Copied',
  copyFailed: 'The browser blocked copying',
}

export type Text = typeof words

export default words
