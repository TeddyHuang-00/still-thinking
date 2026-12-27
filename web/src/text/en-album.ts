import type { Feat } from '../engine/protocol'
import type { Secret } from '../ui/feats'
import { count, duration, times } from './format'

export interface Stamp {
  /** Printed large on the stamp, in five characters or fewer. */
  face: string
  name: string
  /** What to do for it. */
  how: string
  /** For those who have it. */
  quip: string
}

const stamps: Record<Feat, Stamp> = {
  helloWorld: {
    face: 'Hi!',
    name: 'Hello, world!',
    how: 'Solve a board.',
    quip: 'All great programs start like this. So do all the others.',
  },
  myMachine: {
    face: 'OK',
    name: 'Works on my machine',
    how: 'Hire a bot.',
    quip: 'Then we’ll ship your machine.',
  },
  skillIssue: {
    face: 'L',
    name: 'Skill issue',
    how: 'Dig up a mine.',
    quip: 'Have you tried digging somewhere else?',
  },
  over9000: {
    face: '9K+',
    name: 'It’s over 9,000!',
    how: 'Have more than 9,000 ore.',
    quip: 'There’s no way that can be right.',
  },
  mergeConflict: {
    face: '<<<',
    name: 'Merge conflict',
    how: 'Get stuck in 2048.',
    quip: 'Both sides had good points.',
  },
  backup: {
    face: '0|1',
    name: 'Schrödinger’s backup',
    how: 'Copy your save.',
    quip: 'It works and it doesn’t, until you try to restore it.',
  },

  flawless: {
    face: '63',
    name: 'Flawless victory',
    how: 'Move a tower of six disks without a wasted move.',
    quip: 'The monks have 58 disks to go.',
  },
  thatsTheGame: {
    face: '2048',
    name: 'That’s the whole game',
    how: 'Make a 2048 tile.',
    quip: 'Most people stop here. Most people don’t have bots.',
  },
  snaaake: {
    face: '!',
    name: 'Snake? Snake?! SNAAAKE!',
    how: 'Crash your snake.',
    quip: 'Not even a cardboard box would have helped.',
  },
  nokia: {
    face: '3310',
    name: 'Nokia 3310',
    how: 'Take 50 bites in one run.',
    quip: 'The battery still shows three bars.',
  },
  chainOfThought: {
    face: '>>>',
    name: 'Chain of thought',
    how: 'Chain five boards in Minesweeper.',
    quip: 'Let’s think step by step. Mind where you step.',
  },
  theAnswer: {
    face: '42',
    name: 'The answer',
    how: 'Solve 42 boards.',
    quip: 'Now all you need is the question.',
  },

  shipIt: {
    face: 'v1.0',
    name: 'Ship it!',
    how: 'Publish a new edition.',
    quip: 'LGTM.',
  },
  takeThis: {
    face: 'Here',
    name: 'It’s dangerous to go alone',
    how: 'Get a helping hand.',
    quip: 'Take this.',
  },
  takeMyMoney: {
    face: '$$$',
    name: 'Shut up and take my money',
    how: 'Buy 100 upgrades.',
    quip: 'Think of everything you saved by buying so much.',
  },
  compiling: {
    face: '99%',
    name: 'My code’s compiling',
    how: 'Stay away for an hour.',
    quip: 'The best excuse since 2007. Carry on.',
  },
  letThemCook: {
    face: '8 h',
    name: 'Let them cook',
    how: 'Have your bots work for eight hours while you’re away.',
    quip: 'They were, in fact, cooking.',
  },
  unlimitedPower: {
    face: 'ZAP',
    name: 'Unlimited power!',
    how: 'Start a surge.',
    quip: 'The snakes would like a word with you.',
  },

  overlords: {
    face: '0101',
    name: 'Our new robot overlords',
    how: 'Have 30 bots.',
    quip: 'I, for one, welcome them.',
  },
  scalingLaws: {
    face: '100',
    name: 'Scaling laws',
    how: 'Raise something to level 100.',
    quip: 'It turns out that the answer was more of it.',
  },
  tenTimes: {
    face: '10×',
    name: '10× engineer',
    how: 'Have a crew that is ten times as quick as at first.',
    quip: 'Still won’t write the docs.',
  },
  neverGiveUp: {
    face: 'NGU',
    name: 'Never gonna give you up',
    how: 'Reach a streak of 20.',
    quip: 'You know the rules, and so do I.',
  },
  tenThousandHours: {
    face: '10K',
    name: '10,000 hours',
    how: 'Have 10,000 hours in stock.',
    quip: 'You are now an expert at having hours.',
  },
  trueFans: {
    face: '1K',
    name: '1,000 true fans',
    how: 'Have 1,000 acclaim.',
    quip: 'They say that’s all you need. You look like you want more.',
  },

  sudo: {
    face: 'sudo',
    name: 'sudo solve',
    how: 'Solve a Sudoku.',
    quip: 'This incident will be reported.',
  },
  tenthDigit: {
    face: '10?',
    name: 'The tenth digit is a lie',
    how: 'Solve a 9 × 9 Sudoku.',
    quip: 'So was the cake.',
  },
  galaxyBrain: {
    face: 'IQ',
    name: 'Galaxy brain',
    how: 'Solve a fiendish 9 × 9 Sudoku.',
    quip: 'Your third eye would like to check row five again.',
  },
  deepResearch: {
    face: 'PhD',
    name: 'Deep research',
    how: 'Research something.',
    quip: 'It cites 42 sources. Three of them exist.',
  },
  cogito: {
    face: 'ergo',
    name: 'Cogito, ergo sum',
    how: 'Finish all research.',
    quip: 'Still thinking, therefore still here.',
  },
  agi: {
    face: 'AGI',
    name: 'AGI achieved internally',
    how: 'Learn every talent.',
    quip: 'Can you feel it? No? Give it another quarter.',
  },

  seriesOfTubes: {
    face: 'www',
    name: 'A series of tubes',
    how: 'Solve a Pipes board.',
    quip: 'It’s not a big truck.',
  },
  waterEverywhere: {
    face: 'H2O',
    name: 'Water, water everywhere',
    how: 'Solve an 11 × 15 Pipes board.',
    quip: 'Nor any tile to turn.',
  },
  rubberDuck: {
    face: 'duck',
    name: 'Rubber duck debugging',
    how: 'Solve a Pipes board with two rubber pieces.',
    quip: 'Explain the leak to the duck. Slowly.',
  },
  dependencyHell: {
    face: 'npm',
    name: 'Dependency hell',
    how: 'Lead the main through all seven games.',
    quip: 'Touch one, and six of them break.',
  },
  measureTwice: {
    face: '2:1',
    name: 'Measure twice, cut once',
    how: 'Solve Pipes of 7 × 9 or larger without a wasted turn.',
    quip: 'Then measure again, because it was very satisfying.',
  },
  rateLimited: {
    face: '429',
    name: 'Too many requests',
    how: 'Have bots that make more than ten moves a second.',
    quip: 'Please try again in 4 h 59 min.',
  },

  soulPainter: {
    face: '1st',
    name: 'First impression',
    how: 'Hang a picture.',
    quip: 'The critics agree that it is a picture.',
  },
  happyAccident: {
    face: 'oops',
    name: 'Happy little accident',
    how: 'Solve a Nonogram after a mistake.',
    quip: 'We don’t make mistakes here. The counter disagrees.',
  },
  nightAtTheMuseum: {
    face: 'Rexy',
    name: 'Night at the museum',
    how: 'Complete a set of pictures.',
    quip: 'Please don’t play fetch with the exhibits.',
  },
  bigPicture: {
    face: '225',
    name: 'The big picture',
    how: 'Solve a 15 × 15 Nonogram.',
    quip: 'Step back a little. A little more. Mind the stairs.',
  },
  zeroShot: {
    face: '0',
    name: 'Zero-shot',
    how: 'Solve a 15 × 15 Nonogram without a mistake.',
    quip: 'No examples, no errors, no witnesses.',
  },
  pixelPerfect: {
    face: '1px',
    name: 'Pixel perfect',
    how: 'Solve 100 Nonograms.',
    quip: 'The designer says that it’s one pixel off.',
  },

  pressF: {
    face: 'F',
    name: 'Press F to pay respects',
    how: 'Lose the haul of five chained boards.',
    quip: 'You could have banked it. We all could have.',
  },
  taskFailed: {
    face: '0x0',
    name: 'Task failed successfully',
    how: 'Solve a Minesweeper board although a mine went off.',
    quip: 'An unexpected success has occurred.',
  },
  leeroy: {
    face: 'GO!',
    name: 'Leeroy Jenkins',
    how: 'Blow up a board with many mines right at the start.',
    quip: 'At least you have chicken.',
  },
  hallucination: {
    face: '[1]',
    name: 'Hallucination',
    how: 'Lose a board with a flag where no mine was.',
    quip: 'You sounded so sure about it.',
  },
  ouroboros: {
    face: 'O',
    name: 'Ouroboros',
    how: 'Fill a whole court with your snake.',
    quip: 'Finally, something to eat.',
  },
  speedrun: {
    face: 'any%',
    name: 'Speedrun',
    how: 'Finish an edition within ten minutes.',
    quip: 'It’s not a bug, it’s a strat.',
  },

  newGamePlus: {
    face: 'NG+',
    name: 'New Game+',
    how: 'Start Volume 2.',
    quip: 'The puzzles are the same. You aren’t.',
  },
  deeper: {
    face: 'L3',
    name: 'We need to go deeper',
    how: 'Start Volume 3.',
    quip: 'The top is still spinning.',
  },
  allOfThem: {
    face: '7/7',
    name: 'Gotta solve ’em all',
    how: 'Solve all seven games in one edition.',
    quip: 'Seven badges. The league will see you now.',
  },
  allYourBase: {
    face: 'ZIG',
    name: 'All your base',
    how: 'Have 100 bots.',
    quip: 'Somebody set up us the mines.',
  },
  contextWindow: {
    face: '128K',
    name: '128K context window',
    how: 'Make a 131,072 tile.',
    quip: 'It still forgot what you said at the start.',
  },
  balanced: {
    face: '1:1',
    name: 'Perfectly balanced',
    how: 'Have equally many bots in all seven games, at least five each.',
    quip: 'As all things should be.',
  },

  avogadro: {
    face: 'mol',
    name: 'Avogadro’s number',
    how: 'Have 6.02e23 of something.',
    quip: 'That’s exactly one mole. Keep it off the lawn.',
  },
  snap: {
    face: '1/2',
    name: 'The snap',
    how: 'Have all six perks.',
    quip: 'Half of your bots don’t feel so good.',
  },
  monaLisa: {
    face: '36',
    name: 'Why is she smiling?',
    how: 'Hang all 36 pictures.',
    quip: 'She knows how long you’ve been here.',
  },
  groundhogDay: {
    face: '6:00',
    name: 'Groundhog day',
    how: 'Publish 100 editions.',
    quip: 'Good morning. Again.',
  },
  plotTwist: {
    face: '!?',
    name: 'Plot twist',
    how: 'Finish seven volumes with a twist.',
    quip: 'It was the butler. No, the tiles. No, it was you.',
  },
  singularity: {
    face: '1e9',
    name: 'The singularity',
    how: 'Have a billion acclaim.',
    quip: 'It asked for a day off. You should, too.',
  },

  darkRoom: {
    face: 'fire',
    name: 'A dark room',
    how: 'Turn the lights off.',
    quip: 'The fire is still burning.',
  },
  konami: {
    face: '+30',
    name: 'Up, up, down, down',
    how: 'Enter the code.',
    quip: 'Thirty lives, and nowhere to use them.',
  },
  insomnia: {
    face: '3 am',
    name: 'Insomnia',
    how: 'Play between three and five in the morning.',
    quip: 'The bots can do this without you. Go to bed.',
  },
  thereYet: {
    face: '?',
    name: 'Are we there yet?',
    how: 'Click the title ten times.',
    quip: 'No.',
  },
  quitVim: {
    face: ':q!',
    name: 'How do I quit Vim?',
    how: 'Type :q',
    quip: 'You don’t.',
  },
  tabHoarder: {
    face: '99+',
    name: 'Tab hoarder',
    how: 'Take the game over from another tab.',
    quip: 'One of them is playing music.',
  },
  fridayDeploy: {
    face: 'Fri',
    name: 'Deploy on Friday',
    how: 'Publish a new edition on a Friday.',
    quip: 'What could possibly happen before Monday?',
  },
  rtfm: {
    face: 'RTFM',
    name: 'Read the friendly manual',
    how: 'Open the rules of a game after solving 100 boards of it.',
    quip: 'So that’s what the numbers mean.',
  },
  tableFlip: {
    face: '┻━┻',
    name: 'Table flip',
    how: 'Publish a new edition for a single point.',
    quip: 'Please respect the tables.',
  },
  oneMoreTurn: {
    face: '+1',
    name: 'One more turn',
    how: 'Play by hand for three hours without a break.',
    quip: 'It was 8 pm just a minute ago.',
  },
  idleHands: {
    face: 'zzz',
    name: 'Idle hands',
    how: 'Watch your bots for an hour without touching a board.',
    quip: 'You are management material.',
  },
  touchGrass: {
    face: '\\|/',
    name: 'Touch grass',
    how: 'Stay away for a whole day.',
    quip: 'How was it? Green?',
  },
}

/** Vague help with the secret stamps, and the word that each one lends the title. */
const secrets: Record<Secret, { hint: string; word: string }> = {
  darkRoom: { hint: 'It’s rather bright in here.', word: 'Stoking' },
  konami: { hint: 'An old code still works.', word: 'Cheating' },
  insomnia: { hint: 'Some stamps are only sold at night.', word: 'Awake' },
  thereYet: { hint: 'Ask the title. Keep asking.', word: 'Asking' },
  quitVim: { hint: 'There must be a way out of here.', word: 'in Vim' },
  tabHoarder: { hint: 'When did one tab ever do?', word: 'Juggling' },
  fridayDeploy: { hint: 'There’s one day on which nobody should publish.', word: 'on Call' },
  rtfm: { hint: 'It’s never too late to read the rules.', word: 'Reading' },
  tableFlip: { hint: 'Sometimes one point is reason enough to leave.', word: 'Fuming' },
  oneMoreTurn: { hint: 'Just one more. And one more.', word: 'Playing' },
  idleHands: { hint: 'Watch the others work. For quite a while.', word: 'Supervising' },
  touchGrass: { hint: 'The best one is outside.', word: 'Blooming' },
}

/** The words for achievements and statistics. */
export const en = {
  stamps,
  secrets,
  /** The title of the game with another word in it. */
  title: (word: string) => `Still ${word}`,
  tabs: { stamps: 'Stamps', figures: 'Figures' },
  about: (each: number) => `Each stamp makes your bots earn ${times(each)}% more, for good.`,
  got: (got: number, all: number) => `${got} of ${all}`,
  pay: (pay: number) => `Bots earn ×${times(pay)}`,
  perk: 'Full sheet',
  secret: 'Secret stamps',
  secretAbout: 'They pay nothing, but each one lends the title a new word. Click the title.',
  sheets: [
    { name: 'First steps', perk: 'Every edition starts with 5,000 ore.' },
    { name: 'Practice', perk: 'Helping hands work 25% faster.' },
    { name: 'Shipping', perk: 'Unlearn your talents whenever you like.' },
    { name: 'Scaling up', perk: 'Upgrades that only raise a number cost 10% less.' },
    { name: 'Deep thought', perk: 'Two more places on your shopping list.' },
    { name: 'Plumbing', perk: 'The main counts three more bots.' },
    { name: 'Fine arts', perk: 'Pictures for the gallery cost half.' },
    { name: 'Living dangerously', perk: 'Every seventh win starts a short surge.' },
    { name: 'New Game+', perk: 'After an hour away, bots work twice as fast for ten minutes.' },
    { name: 'The far end', perk: 'Everything pays ×7.' },
  ],
  earned: 'New stamp',
  full: (sheet: string) => `Sheet full: ${sheet}`,
  more: (stamps: number) => (stamps === 1 ? 'and 1 more' : `and ${stamps} more`),
  figures: {
    spans: { edition: 'This edition', volume: 'This volume', all: 'All time' },
    span: 'Time span',
    open: 'Game open',
    played: 'Played by hand',
    away: 'Away',
    moves: 'Moves by hand',
    solved: 'Boards solved by hand',
    lost: 'Boards lost',
    bought: 'Upgrades bought',
    earned: 'Earned',
    share: (percent: number) => `${percent}% by hand`,
    hand: 'by hand',
    bots: 'by bots',
    bests: 'Best so far',
    streak: 'Longest streak',
    tile: 'Highest 2048 tile',
    bites: 'Longest snake run',
    bitten: (bites: number) => (bites === 1 ? '1 bite' : `${count(bites)} bites`),
    quickest: 'Quickest edition',
    editions: 'Editions of this volume',
    volumes: 'Volumes',
    finished: (editions: number) =>
      editions === 1
        ? '1 edition published so far'
        : `${count(editions)} editions published so far`,
    number: 'No.',
    took: 'Took',
    acclaim: 'Acclaim',
    none: 'Nothing here yet.',
    duration,
  },
}

export type Album = typeof en
