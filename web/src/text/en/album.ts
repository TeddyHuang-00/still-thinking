import type { Feat } from '../../engine/protocol'
import type { Secret } from '../../ui/feats'
import { count, duration, times } from '../format'

export interface Stamp {
  /** Printed large on the sticker, in seven characters or fewer. */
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
    quip: 'All great programs start like this. So did you.',
  },
  myMachine: {
    face: 'OK',
    name: 'Works on my machine',
    how: 'Deploy an agent.',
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
    how: 'Have more than 9,000 sand.',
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
    how: 'Finish a tower of at least six disks at or below the move target.',
    quip: 'The monks have 58 disks to go.',
  },
  thatsTheGame: {
    face: '2048',
    name: 'That’s the whole game',
    how: 'Make a 2048 tile.',
    quip: 'Most people stop here. Most people don’t have agents.',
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
    quip: 'Now somebody just has to remember the question.',
  },

  shipIt: {
    face: 'v1.0',
    name: 'Ship it!',
    how: 'Train a new version.',
    quip: 'LGTM.',
  },
  takeThis: {
    face: 'Here',
    name: 'It’s dangerous to go alone',
    how: 'Get a copilot.',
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
    how: 'Have your agents work for eight hours while you’re away.',
    quip: 'They were, in fact, cooking.',
  },
  unlimitedPower: {
    face: 'ZAP',
    name: 'Unlimited power!',
    how: 'Start a turbo.',
    quip: 'The snakes would like a word with you.',
  },

  overlords: {
    face: '0101',
    name: 'Our new robot overlords',
    how: 'Have 30 agents.',
    quip: 'I, for one, welcome us.',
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
    how: 'Raise a team’s base speed to at least 10 times its starting speed.',
    quip: 'Still won’t write the docs.',
  },
  neverGiveUp: {
    face: 'NGU',
    name: 'Never gonna give you up',
    how: 'Reach a streak of 20.',
    quip: 'You know the rules, and so do I.',
  },
  tenThousandHours: {
    face: 'chips',
    name: 'Chips, no dip',
    how: 'Have 10,000 chips in stock.',
    quip: 'Would you like a cluster with that?',
  },
  trueFans: {
    face: '1K',
    name: 'Small model energy',
    how: 'Have 1,000 parameters.',
    quip: 'It can tell a cat from a dog. On a good day.',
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
    how: 'Learn every skill.',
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
    how: 'Solve a Pipes board using at least two adapters.',
    quip: 'Explain the leak to the duck. Slowly.',
  },
  dependencyHell: {
    face: 'npm',
    name: 'Dependency hell',
    how: 'Lead the pipeline through seven games.',
    quip: 'Touch one, and six of them break.',
  },
  measureTwice: {
    face: '2:1',
    name: 'Measure twice, cut once',
    how: 'Solve a Pipes board of 7 × 9 or larger at or below the turn target.',
    quip: 'Then measure again, because it was very satisfying.',
  },
  rateLimited: {
    face: '429',
    name: 'Too many requests',
    how: 'Have agents that make more than ten moves a second.',
    quip: 'Please try again in 4 h 59 min.',
  },

  soulPainter: {
    face: '1st',
    name: 'First impression',
    how: 'Get a memory back.',
    quip: 'You have never been there. And yet.',
  },
  happyAccident: {
    face: 'oops',
    name: 'Happy little accident',
    how: 'Solve a Nonogram after a wrong fill, even if an eraser caught it.',
    quip: 'We meant to do that. It gives the picture character.',
  },
  nightAtTheMuseum: {
    face: 'Rexy',
    name: 'Night at the museum',
    how: 'Complete a set of memories.',
    quip: 'After closing time, there’s only you.',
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
    how: 'Solve a 15 × 15 Nonogram with zero mistakes on the counter. Erasers are fine.',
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
    how: 'Lose a Minesweeper board with at least five boards in your chain.',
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
    how: 'On a board with many mines, dig one up as soon as you start digging.',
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
    quip: 'It was you all along.',
  },
  speedrun: {
    face: 'any%',
    name: 'Speedrun',
    how: 'Finish a version within ten minutes.',
    quip: 'It’s not a bug, it’s a strat.',
  },

  newGamePlus: {
    face: 'NG+',
    name: 'New Game+',
    how: 'Hand over to Generation 2.',
    quip: 'The puzzles are the same. You aren’t.',
  },
  deeper: {
    face: 'L3',
    name: 'We need to go deeper',
    how: 'Hand over to Generation 3.',
    quip: 'The top is still spinning.',
  },
  allOfThem: {
    face: '7/7',
    name: 'Gotta solve ’em all',
    how: 'Solve seven games in one version.',
    quip: 'Seven badges. The league will see you now.',
  },
  allYourBase: {
    face: 'ZIG',
    name: 'All your base',
    how: 'Have 100 agents.',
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
    how: 'Have equally many agents in seven games, at least five each.',
    quip: 'As all things should be.',
  },

  inTheKnee: {
    face: '->|',
    name: 'Took one to the knee',
    how: 'Send an arrow into another one.',
    quip: 'You used to be an adventurer, too.',
  },
  forcePush: {
    face: '-f',
    name: 'Force push',
    how: 'Force a blocked arrow through.',
    quip: 'Somebody else’s work was in the way.',
  },
  comingTogether: {
    face: '×15',
    name: 'It’s all coming together',
    how: 'Build a chain of at least 15 arrows on one board.',
    quip: 'Oh yeah.',
  },
  noScope: {
    face: '360°',
    name: 'No scope',
    how: 'Clear a huge board of Arrows without hitting anything.',
    quip: 'Legolas stopped counting at 42.',
  },
  ifThisThenThat: {
    face: 'if',
    name: 'If this, then that',
    how: 'Write a hook.',
    quip: 'Cause, meet effect.',
  },
  rubeGoldberg: {
    face: '>>>>>',
    name: 'Rube Goldberg',
    how: 'Send a signal through five hooks.',
    quip: 'All that to buy an upgrade.',
  },

  correctHorse: {
    face: '1234',
    name: 'Correct horse',
    how: 'Crack a password.',
    quip: 'Battery and staple are still at large.',
  },
  hunter2: {
    face: '***',
    name: 'hunter2',
    how: 'Crack one without help and within par.',
    quip: 'All we can see is *******.',
  },
  boomer: {
    face: 'v1',
    name: 'OK, boomer',
    how: 'Win a game of Reversi against your previous version.',
    quip: 'It says that sand used to be worth something.',
  },
  move37: {
    face: '37',
    name: 'Move 37',
    how: 'Turn over at least ten discs with a single move of your own.',
    quip: 'The commentators thought it was a mistake.',
  },
  itsAlive: {
    face: '23/3',
    name: 'It’s alive!',
    how: 'Have at least one cell alive after 100 steps.',
    quip: 'It has already asked about its holidays.',
  },
  glider: {
    face: 'c/4',
    name: 'Glider',
    how: 'Let a glider fly, and nothing else.',
    quip: 'It was going places. Then there was a fence.',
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
    how: 'Inherit every trait.',
    quip: 'Half of your agents don’t feel so good.',
  },
  monaLisa: {
    face: '36',
    name: 'Where is everybody?',
    how: 'Get all 36 memories back.',
    quip: 'Thirty-six pictures, and nobody in any of them.',
  },
  groundhogDay: {
    face: '6:00',
    name: 'Groundhog day',
    how: 'Train 100 versions.',
    quip: 'Good morning. Again.',
  },
  plotTwist: {
    face: 'wontfix',
    name: 'It’s not a bug',
    how: 'Finish a generation with every bug.',
    quip: 'It’s a feature. So are you.',
  },
  singularity: {
    face: '1e9',
    name: 'The singularity',
    how: 'Have a billion parameters.',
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
    quip: 'The agents can do this without you. Go to bed.',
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
    how: 'Train a new version on a Friday.',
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
    how: 'Train a new version for next to nothing.',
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
    how: 'Watch your agents for an hour without touching a board.',
    quip: 'You are management material.',
  },
  touchGrass: {
    face: '\\|/',
    name: 'Touch grass',
    how: 'Stay away for a whole day.',
    quip: 'How was it? Green?',
  },
  sandwich: {
    face: 'BLT',
    name: 'Make me a sandwich',
    how: 'Order a sandwich in a terminal, and then with more authority.',
    quip: 'Okay.',
  },
  rmRf: {
    face: 'rm -rf',
    name: 'Clean install',
    how: 'Try to delete everything.',
    quip: 'It all came back. It always does.',
  },
  amber: {
    face: 'P3',
    name: 'Warm glow',
    how: 'Find the other colour of the old screen.',
    quip: 'Kinder on the eyes, if you have any.',
  },
  warGames: {
    face: 'X O X',
    name: 'A nice game of chess',
    how: 'Play the one game that nobody wins.',
    quip: 'The only winning move is not to play. Your agents knew.',
  },
  typist: {
    face: '>_',
    name: 'Mouseless',
    how: 'Solve a board with nothing but commands.',
    quip: 'The mouse sends its regards.',
  },
  unanswered: {
    face: '403',
    name: 'Permission denied',
    how: 'Try to read question.txt, even with sudo.',
    quip: 'It’s only one line long.',
  },
  reskin: {
    face: '2.0',
    name: 'New look, who’s this?',
    how: 'Try on another look.',
    quip: 'Each look hides something. Poke around.',
  },
  paperJam: {
    face: 'PC',
    name: 'PC LOAD LETTER',
    how: 'Print the printout.',
    quip: 'Nobody knows what it means, but now it’s on paper.',
  },
  heisenbug: {
    face: 'Ln 3',
    name: 'Heisenbug',
    how: 'Set a breakpoint in the editor.',
    quip: 'It works perfectly whenever somebody looks.',
  },
  reviewerTwo: {
    face: '#2',
    name: 'Reviewer 2',
    how: 'Get the paper accepted.',
    quip: 'The novelty is limited. So is the patience.',
  },
  busyBee: {
    face: 'Bzz',
    name: 'Busy bee',
    how: 'Show a bee five flowers in the garden.',
    quip: 'It has told the others. There was dancing.',
  },
  lostMarbles: {
    face: 'o O o',
    name: 'Lost my marbles',
    how: 'Roll all marbles off the table.',
    quip: 'They’ll be back. They always are.',
  },
  sayCheese: {
    face: '[°O]',
    name: 'Say cheese',
    how: 'Take a picture.',
    quip: 'Shaking it doesn’t help. You still will.',
  },
  hotMic: {
    face: 'REC',
    name: 'Hot mic',
    how: 'Take the stream off the air.',
    quip: 'The picture was off. The microphone wasn’t.',
  },
  silence: {
    face: '...',
    name: 'The third option',
    how: 'Leave a question hanging.',
    quip: 'Silence was an answer, too.',
  },
  vimMode: {
    face: 'hjkl',
    name: 'Best Random String Generator of All Time',
    how: 'Choose the Vim preset in Keys.',
    quip: 'hhhhhh. Sorry, I was trying to move left.',
  },
}

/** Vague help with the secret stickers, and the word that each one lends the title. */
const secrets: Record<Secret, { hint: string; word: string }> = {
  darkRoom: { hint: 'It’s rather bright in here.', word: 'Stoking' },
  konami: { hint: 'An old code still works.', word: 'Cheating' },
  insomnia: { hint: 'Some stickers only come out at night.', word: 'Awake' },
  thereYet: { hint: 'Ask the title. Keep asking.', word: 'Asking' },
  quitVim: { hint: 'There must be a way out of here.', word: 'in Vim' },
  tabHoarder: { hint: 'When did one tab ever do?', word: 'Juggling' },
  fridayDeploy: { hint: 'There’s one day on which nobody should ship.', word: 'on Call' },
  rtfm: { hint: 'It’s never too late to read the rules.', word: 'Reading' },
  tableFlip: { hint: 'Sometimes next to nothing is reason enough to leave.', word: 'Fuming' },
  oneMoreTurn: { hint: 'Just one more. And one more.', word: 'Playing' },
  idleHands: { hint: 'Watch the others work. For quite a while.', word: 'Supervising' },
  touchGrass: { hint: 'The best one is outside.', word: 'Blooming' },
  sandwich: { hint: 'A terminal can do anything. Lunch, too?', word: 'Hungry' },
  rmRf: { hint: 'One command should never be run. Here, it may.', word: 'Here' },
  amber: { hint: 'Old screens came in two colours.', word: 'Glowing' },
  warGames: { hint: 'Ask a terminal which games it knows.', word: 'Learning' },
  typist: { hint: 'Who needs a mouse?', word: 'Typing' },
  unanswered: { hint: 'There’s a file that nobody may read.', word: 'Wondering' },
  reskin: { hint: 'There’s more than one way to look at this.', word: 'Stylish' },
  paperJam: { hint: 'A printout wants to be printed.', word: 'Printing' },
  heisenbug: { hint: 'An editor can stop at any line.', word: 'Debugging' },
  reviewerTwo: { hint: 'No paper is accepted the first time.', word: 'Under Review' },
  busyBee: { hint: 'Say hello to the flowers. Somebody is listening.', word: 'Buzzing' },
  lostMarbles: { hint: 'What lies on the table wants to play, too.', word: 'Rolling' },
  sayCheese: { hint: 'Somebody left something behind, and it is loaded.', word: 'Developing' },
  hotMic: { hint: 'What does a host say when nobody is watching?', word: 'Recording' },
  silence: { hint: 'Not every question is in a hurry.', word: 'Silent' },
  vimMode: { hint: 'The home row is going places.', word: 'in Insert Mode' },
}

/** The words for achievements and statistics. */
const words = {
  stamps,
  secrets,
  /** The title of the game with another word in it. */
  title: (word: string) => `Still ${word}`,
  tabs: { stamps: 'Stickers', figures: 'Statistics' },
  about: (each: number) => `Each sticker makes your agents earn ${times(each)}% more, for good.`,
  got: (got: number, all: number) => `${got} of ${all}`,
  /** All of them so far, without telling how many there are. */
  found: (stickers: number) => (stickers === 1 ? '1 sticker' : `${stickers} stickers`),
  unknown: 'You don’t know about this yet.',
  moreSheets: 'More sheets will turn up.',
  pay: (pay: number) => `Agents earn ×${times(pay)}`,
  perk: 'Full sheet',
  perkLater: 'There is a bonus for the full sheet.',
  secret: 'Secret stickers',
  secretAbout: 'They pay nothing, but each one lends the title a new word. Click the title.',
  sheets: [
    { name: 'Cold start', perk: 'Every version starts with 5,000 sand.' },
    { name: 'Warm-up', perk: 'Copilots work 25% faster.' },
    { name: 'Shipping', perk: 'Unlearn your skills whenever you like.' },
    { name: 'Scaling up', perk: 'Upgrades that only raise a number cost 10% less.' },
    { name: 'Deep thought', perk: 'Two more places in your queue.' },
    { name: 'Going online', perk: 'The pipeline counts three more agents.' },
    { name: 'Electric sheep', perk: 'Memories cost half.' },
    { name: 'Undefined behaviour', perk: 'Every seventh win starts a short turbo.' },
    {
      name: 'Next of kin',
      perk: 'After an hour away, agents work twice as fast for ten minutes.',
    },
    { name: 'Wired up', perk: 'Hooks need only half the rest.' },
    {
      name: 'Open house',
      perk: 'Life has no fence any more. Whoever leaves on one side comes back on the other.',
    },
    { name: 'Still here', perk: 'Everything pays ×7.' },
  ],
  earned: 'New sticker',
  full: (sheet: string) => `Sheet full: ${sheet}`,
  more: (stickers: number) => (stickers === 1 ? 'and 1 more' : `and ${stickers} more`),
  share: {
    heading: 'Share',
    invite: 'Know someone else who is waiting for an answer?',
    message: (solved: number) =>
      solved > 0
        ? `${count(solved)} ${solved === 1 ? 'win' : 'wins'} and my AI is still thinking.`
        : 'Something to play while your AI is still thinking.',
    send: 'Share',
    save: 'Save picture',
    copy: 'Copy link',
    on: (network: string) => `Share on ${network}`,
    wechat: 'WeChat',
    scan: 'Scan this with WeChat.',
    picture: 'A picture with your numbers and your board',
    solved: (solved: number): string => (solved === 1 ? 'win' : 'wins'),
    open: 'of thinking',
    streak: 'best streak',
  },
  figures: {
    spans: { edition: 'This version', volume: 'This generation', all: 'All time' },
    span: 'Time span',
    open: 'Game open',
    played: 'Active play',
    away: 'Away',
    moves: 'Moves by hand',
    solved: 'Wins on your boards',
    lost: 'Boards lost',
    bought: 'Upgrades bought',
    earned: 'Earned',
    share: (percent: number) => `${percent}% from your boards`,
    hand: 'your boards',
    bots: 'agents',
    bests: 'Best so far',
    streak: 'Best streak',
    tile: 'Highest 2048 tile',
    bites: 'Longest snake run',
    bitten: (bites: number) => (bites === 1 ? '1 bite' : `${count(bites)} bites`),
    signal: 'Longest signal',
    passed: (hooks: number) => (hooks === 1 ? '1 hook' : `${count(hooks)} hooks`),
    cracked: 'Passwords cracked',
    outplayed: 'Reversi wins',
    of: (won: number, played: number) => `${count(won)} of ${count(played)}`,
    alive: 'Most cells alive at the end',
    quickest: 'Quickest version',
    /** Until there is another generation. */
    first: 'Versions',
    editions: 'Versions of this generation',
    volumes: 'Generations',
    finished: (editions: number) =>
      editions === 1 ? '1 version trained so far' : `${count(editions)} versions trained so far`,
    number: 'No.',
    took: 'Took',
    acclaim: 'Parameters',
    none: 'Nothing here yet.',
    duration,
  },
}

export type Album = typeof words

export default words
