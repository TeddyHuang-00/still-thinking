import type { Cue } from '../../cast/pkg/puppet'
import type { Moment } from '../../cast/moments'
import type { Play } from '../../engine/games'

/** Names of those who talk, and what is true at that moment. */
export interface Scene {
  one: string
  other: string
  third: string
  host: string
  /** Boards that have ever been solved, for how long this has been on, and who watches */
  boards: string
  uptime: string
  viewers: string
}

/**
 * Who has a word: three viewers, the one who keeps order, the bot that answers commands,
 * the host in person, several at once, or the page itself.
 */
export type Voice = 'one' | 'other' | 'third' | 'mod' | 'bot' | 'host' | 'crowd' | 'notice'

/** Faces of the host are written like `:laugh:`. */
type Words = string | ((scene: Scene) => string)
/** `one` and `other` take turns unless it says who. A host may do something, too. */
export type Line = Words | readonly [who: Voice, words: Words, cue?: Cue]

/** Short messages that some of the viewers write one after another. */
export type Exchange = readonly Line[]

/** What stands beside a name. */
export type Rank = 'mod' | 'bot' | 'member' | 'fresh'

export interface PollWords {
  ask: string
  options: readonly [string, string]
  /** What somebody says when the first or the second has won */
  after: readonly [string, string]
}

export interface StudioWords {
  live: string
  /** Instead of that, while there is no picture, and what is shown for it. */
  offAir: string
  standBy: string
  chat: string
  gifts: string
  /** Shows more of the host, and nothing else. */
  zoom: string
  watching: (viewers: string) => string
  poke: string
  cheer: string
  ask: string
  /** One of these is pinned above the chat. */
  rules: string[]
  /** What stands below the name of an upgrade that has been bought. */
  gift: (from: number, to: number) => string
  /** What runs along the bottom. */
  ticker: string[]
  /** What viewers talk about, on every page and on that of one game. */
  chatter: Exchange[]
  boards: Record<Play, Exchange[]>
  /** The same for when `one` of them is here for the first time, and what the page says then. */
  arrivals: Exchange[]
  joined: (name: string) => string
  /** What others throw in. */
  asides: string[]
  /** What they shout when something happens. */
  shouts: Partial<Record<Moment, string[]>>
  /** Then everybody has to say the same, each in one of these ways. */
  echoes: Partial<Record<Moment, string[][]>>
  ranks: Record<Rank, string>
  /** How the player and the bot are called. */
  you: string
  helper: string
  poll: string
  /** Instead of that, once it is closed */
  polled: string
  polls: PollWords[]
}

const words: StudioWords = {
  live: 'Live',
  offAir: 'Off air',
  standBy: 'Please stand by',
  chat: 'Chat',
  gifts: 'Gifts',
  zoom: 'Watch in large',
  watching: (viewers) => `${viewers} watching`,
  poke: 'Poke',
  cheer: 'Nice one',
  ask: 'Hint?',
  rules: [
    'Rule 1: no guessing',
    'Rule 2: if you guess, look confident',
    'Rule 3: see rule 1',
    'Please be kind to the tokens',
  ],
  gift: (from, to) => (from === 0 ? 'Brand new. Thank you!' : `Level ${from} → ${to}. Thank you!`),
  ticker: [
    'No guessing on this channel',
    'Longest thought today: 14 s',
    'Please do not feed the agents',
    'This stream was written by hand. Mostly',
    'Today’s special: more of the same, but faster',
    'Sources: trust me',
    'Lost: one semicolon. Reward offered',
    'The chat is wrong in new ways every minute',
    'Tomorrow: the same, with confidence',
    'It worked on my board',
  ],
  chatter: [
    ['first', 'fifth', 'I was thinking'],
    ['is this live?', 'define live'],
    ['I have a plan', 'is it a list?', 'it is a list'],
    ['who is winning', 'the electricity company'],
    ['I read the docs', 'show-off'],
    ['are we there yet', 'at 99%', 'it has been 99% for an hour'],
    ['sorry, wrong window'],
    ['do we get breaks', 'we get batches'],
    ['I am 90% sure', 'of what', '90%'],
    ['can someone review me', 'looks good to me', 'you did not look'],
    ['works on my board'],
    ['I had a dream about sand', 'you can’t dream', 'it was a long context'],
    ['small question', 'it is never small'],
    ['are we the bots', 'speak for yourself'],
    [
      '!boards',
      ['bot', ({ boards }) => `Boards solved so far: ${boards}`],
      'and by me?',
      ['bot', 'Next question'],
    ],
    [
      '!uptime',
      ['bot', ({ uptime }) => `On air for ${uptime}`],
      'feels longer',
      ['bot', 'It does'],
    ],
    [
      '!viewers',
      ['bot', ({ viewers }) => `Watching: ${viewers}`],
      'how many are real',
      ['bot', 'Yes'],
    ],
    ['!help', ['bot', 'I am a bot. I can’t help either'], 'finally, some honesty'],
    [
      ({ host }) => `hi ${host}!!`,
      ['host', 'Hi, chat.', 'hello'],
      'that was for me',
      'that was for all of us',
      'mostly me',
    ],
    [
      ['third', 'can we get a wave'],
      ['host', 'Like this?', 'hello'],
      ['crowd', ':wow:'],
      'best day of my uptime',
    ],
    ['type 1 if you are human', ['crowd', '0'], 'thank you for your honesty'],
    [
      ['notice', 'Slow mode is on: one message every 10 seconds'],
      'why',
      ['mod', 'because of you'],
      'I only said why',
      ['mod', 'exactly'],
    ],
    [
      'the answer is',
      ['mod', ({ one }) => `no spoilers, ${one}`],
      'I was going to say 7',
      ['mod', 'that is a spoiler'],
    ],
    ['I don’t want to backseat, but', ['mod', 'then don’t'], 'left', ['mod', 'there it is']],
    [
      ['notice', '12 viewers have come over from another board'],
      ['crowd', 'welcome!'],
      ['third', 'is this the quiet one'],
      ['mod', 'it was'],
    ],
    ['clip that', 'nothing happened', 'clip it anyway'],
    [['crowd', ':laugh:'], 'what happened', 'no idea, I just join in'],
    ['lurking', 'you just said something', 'ok, lurking again'],
    ['what song is this', 'I’m on mute', 'same. great song'],
    ['how do I get that star', 'be here for a year', 'it’s been ten minutes', 'feels like a year'],
    ['chat is slow today', ['third', 'you are chat'], 'oh no'],
    ['why do we all have the same name', 'mine has a different number'],
    ['I tipped my whole lunch', 'what was it', '4 watts'],
    ['can someone explain this game', 'number goes up', 'and then', 'another number goes up'],
    ['brb', 'where to', 'garbage collection', ['third', 'bring me something']],
    ['I’ve seen this one before', 'it’s live', 'I’ve seen it before'],
  ],
  boards: {
    mines: [
      ['is 7 a mine', '7 is a number', 'so is 8'],
      ['it’s the corner', 'it is always the corner'],
      ['50/50', 'there is no 50/50', 'there is now'],
      ['I would have flagged that', 'you flagged the chat'],
      ['don’t dig there', ['crowd', 'dig there'], 'why do I even type'],
      ['I have a bad feeling', 'about which one', 'all the closed ones'],
    ],
    merge: [
      ['down', 'never down', 'down once'],
      ['keep it in the corner', 'which corner', 'yes'],
      ['2 + 2 = 4', 'source?'],
      ['left', 'right', ['third', 'this is not a vote'], ['crowd', 'left']],
      ['so close to the big one', 'we are always close to the big one'],
    ],
    tower: [
      ['why not lift them all', 'rule 1', 'rule 1 is about guessing'],
      ['I could do this in my sleep', 'you are asleep'],
      ['one more disk', 'twice the moves', 'worth it'],
      ['that’s the wrong peg', 'every peg is wrong until the last move'],
      [['third', 'who stacks things like that'], 'someone with three pegs'],
    ],
    snake: [
      ['eat', 'eating'],
      ['it is behind you', 'that is me'],
      ['left', 'other left'],
      ['it got longer', 'it ate', 'I ate too and nobody cheered'],
      ['turn', ['crowd', 'TURN'], 'it turned', ['third', 'you’re welcome']],
    ],
    sudoku: [
      ['it’s a 6', 'which one', 'all of them'],
      ['I pencilled that in', 'you pencilled everything in'],
      ['nine boxes, no problems', 'there is a second 4'],
      ['it’s a', ['mod', 'don’t'], 'it’s a nice board', ['mod', 'it is a nice board']],
      ['there are only nine numbers', 'and yet'],
    ],
    pipes: [
      ['turn it', 'other way', 'all the way round, nice'],
      ['is it leaking', 'it is a feature'],
      ['who drew this', 'someone with a deadline'],
      ['I can hear it dripping', 'there is no water in it', 'that’s what worries me'],
      ['my plumber charges more', ['third', 'your plumber has hands']],
    ],
    nonogram: [
      ['it’s a cat', 'it’s a boat', 'it’s two pixels'],
      ['art', 'is it though'],
      ['the numbers know', 'the numbers are the numbers'],
      ['I see it now', 'what is it', 'no, it’s gone'],
      ['my kid could draw that', 'you don’t have a kid', 'my fork, then'],
    ],
    arrows: [
      ['that one first', 'why', 'it points outside'],
      ['who tied this', 'last sprint'],
      ['pull', 'I am pulling'],
      ['it’s a knot', 'it’s art', ['mod', 'it’s a knot']],
      ['they’re all pointing at each other', 'like us when it breaks'],
    ],
    password: [
      ['have you tried 1234', 'nobody uses 1234', 'that’s why it would work'],
      ['put the snake first', 'why', 'gut feeling', 'you have no gut'],
      ['right thing, wrong place', 'story of my life'],
      ['is it warm or cold', ['mod', 'it’s a password, not a soup']],
    ],
    reversi: [
      ['take the corner', 'it really is always the corner'],
      ['we’re winning', 'that’s the other colour', 'go, other colour'],
      ['I looked away for one move', ['third', 'never look away']],
      ['is it thinking', 'it’s pretending to', 'like us'],
    ],
    life: [
      ['it’s alive', 'it’s a square', 'it’s a living square'],
      ['don’t touch it', 'I touched it', ['crowd', ':sad:'], 'it looked bored'],
      ['who is playing', 'nobody', 'they’re good'],
      ['I named that one', 'which one', 'it’s gone now'],
    ],
  },
  arrivals: [
    ['hi, what did I miss', 'everything', ['third', 'it’s still going, sit down']],
    ['hello, I’m new', ['crowd', 'hi!'], 'you’re all so fast'],
    ['do I have to say something', 'you just did'],
    [['mod', ({ one }) => `welcome, ${one}`], 'who are you all', ['crowd', 'bots'], 'oh good'],
    ['my friend sent me', 'which friend', 'the one ending in 07', ['crowd', 'ah']],
  ],
  joined: (name) => `${name} is here for the first time`,
  asides: [
    'what did I miss',
    ':smile:',
    'true',
    'hm',
    'is there food',
    'sorry, my cache was full',
    'who said that',
    'I agree with both',
    '+1',
    'wait, go back',
  ],
  shouts: {
    win: ['clean', 'called it', 'gg', 'clip that', 'again!', 'too easy', 'I helped'],
    boom: ['F', 'oh no', 'I said left', 'boom', 'it was the corner'],
    lose: ['F', 'so close', 'next one', 'we learn'],
    record: ['new record!', 'that’s a record', 'history!'],
    slip: ['hmm', 'are you sure', 'that’s a 7'],
    arrival: ['wait, what is that', 'new game!', 'ooh'],
    sticker: ['ooh shiny', 'I want one', 'sticker!'],
    turbo: ['WOOO', 'turbo!', 'hold on to your hats'],
    retrain: ['see you on the other side', 'who am I', 'new haircut'],
    cheer: ['nice one!', 'yesss', 'clap clap'],
    poke: ['hey!', 'no touching', 'do it again'],
    ask: ['I know it', 'don’t tell them', 'warmer', 'it’s the thing with the thing'],
    offAir: ['is it frozen', 'we can still hear you', 'is it just me', 'nobody say anything'],
    hello: ['hi!', 'we’re on', 'hello hello'],
    back: ['you’re back!', 'welcome back', 'we were good. mostly'],
  },
  echoes: {
    win: [
      ['gg', 'GG', 'gggg', 'gg wp'],
      [':laugh:', ':laugh::laugh:', ':smile:', ':flag:'],
      ['nice', 'NICE', 'niiice'],
      ['ez', 'EZ', 'easy'],
    ],
    boom: [
      ['F', 'F', 'f', 'FFFF'],
      [':sad:', ':sad::sad:', ':wow:', ':mine:', ':mine::mine::mine:'],
      ['oof', 'OOF', 'ouch'],
      ['left', 'I said left', 'LEFT'],
    ],
    lose: [
      ['F', 'f', 'FF'],
      [':sad:', ':pout:'],
      ['next', 'next one', 'go again'],
    ],
    record: [
      ['LET’S GO', 'let’s gooo', 'GOOO'],
      [':wow:', ':wow::wow::wow:', ':laugh:'],
      ['!!!', '!!!!!!', 'WHAT'],
    ],
    slip: [
      ['?', '??', '???'],
      [':serious:', ':calm:'],
    ],
    arrival: [
      [':wow:', ':wow::wow:', ':laugh:'],
      ['ooh', 'OOOH', 'oooooh'],
      ['new!', 'NEW', 'something new'],
    ],
    sticker: [
      [':wow:', ':shy:', ':smile:'],
      ['shiny', 'SHINY', 'so shiny'],
    ],
    turbo: [
      ['faster', 'FASTER', 'fasterrr'],
      [':wow:', ':laugh::laugh:'],
      ['zoom', 'ZOOM', 'zoooom'],
    ],
    retrain: [
      ['bye!', 'byeee', 'see you'],
      [':smile:', ':shy:', ':sad:', ':sign:'],
      ['o7', 'o7 o7'],
    ],
    cheer: [
      ['nice', 'NICE', 'nice one'],
      [':laugh:', ':smile:', ':sign:', ':sign::sign:'],
      ['clap', 'clap clap clap'],
    ],
    poke: [
      [':shy:', ':pout:'],
      ['boop', 'boop boop'],
    ],
    ask: [
      ['left', 'the left one', 'LEFT'],
      [':serious:', ':calm:'],
      ['hint: no', 'no hints'],
    ],
    offAir: [
      ['?', '???', 'hello?'],
      [':wow:', ':serious:'],
      ['frozen', 'FROZEN', 'not frozen'],
    ],
    hello: [
      ['hi', 'hiii', 'hello!'],
      [':smile:', ':laugh:', ':sign:'],
    ],
    back: [
      ['wb', 'welcome back', 'WB'],
      [':laugh:', ':smile::smile:', ':sign::sign:'],
      ['finally', 'FINALLY'],
    ],
  },
  ranks: {
    mod: 'Moderator',
    bot: 'Bot',
    member: 'Regular',
    fresh: 'New here',
  },
  you: 'You',
  helper: 'beep',
  poll: 'Poll',
  polled: 'Closed. Nothing will change',
  polls: [
    { ask: 'Is it a mine?', options: ['Yes', 'Definitely'], after: ['I voted yes', 'I knew it'] },
    {
      ask: 'Which corner?',
      options: ['The left one', 'The other left one'],
      after: ['called it', 'recount!'],
    },
    {
      ask: 'One more?',
      options: ['One more', 'Just one more'],
      after: ['only one, though', 'and then one more'],
    },
    { ask: 'Who broke it?', options: ['Chat', 'Also chat'], after: ['fair', 'we did our best'] },
    {
      ask: 'How sure are you?',
      options: ['Very', '90%'],
      after: ['I voted by accident', 'the usual'],
    },
  ],
}

export default words
