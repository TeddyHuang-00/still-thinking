import type { Moment } from '../../cast/moments'
import type { GameId } from '../../engine/protocol'

/** Short messages that some of the viewers write one after another. */
export type Exchange = string[]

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
  boards: Record<GameId, Exchange[]>
  /** What they shout when something happens. */
  shouts: Partial<Record<Moment, string[]>>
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
  ],
  boards: {
    mines: [
      ['is 7 a mine', '7 is a number', 'so is 8'],
      ['it’s the corner', 'it is always the corner'],
      ['50/50', 'there is no 50/50', 'there is now'],
      ['I would have flagged that', 'you flagged the chat'],
    ],
    merge: [
      ['down', 'never down', 'down once'],
      ['keep it in the corner', 'which corner', 'yes'],
      ['2 + 2 = 4', 'source?'],
    ],
    tower: [
      ['why not lift them all', 'rule 1', 'rule 1 is about guessing'],
      ['I could do this in my sleep', 'you are asleep'],
      ['one more disk', 'twice the moves', 'worth it'],
    ],
    snake: [
      ['eat', 'eating'],
      ['it is behind you', 'that is me'],
      ['left', 'other left'],
    ],
    sudoku: [
      ['it’s a 6', 'which one', 'all of them'],
      ['I pencilled that in', 'you pencilled everything in'],
      ['nine boxes, no problems', 'there is a second 4'],
    ],
    pipes: [
      ['turn it', 'other way', 'all the way round, nice'],
      ['is it leaking', 'it is a feature'],
      ['who drew this', 'someone with a deadline'],
    ],
    nonogram: [
      ['it’s a cat', 'it’s a boat', 'it’s two pixels'],
      ['art', 'is it though'],
      ['the numbers know', 'the numbers are the numbers'],
    ],
    arrows: [
      ['that one first', 'why', 'it points outside'],
      ['who tied this', 'last sprint'],
      ['pull', 'I am pulling'],
    ],
  },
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
    offAir: ['is it frozen', 'we can still hear you', 'is it just me', 'nobody say anything'],
    hello: ['hi!', 'we’re on', 'hello hello'],
    back: ['you’re back!', 'welcome back', 'we were good. mostly'],
  },
}

export default words
