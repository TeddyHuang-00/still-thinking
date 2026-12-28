import type { SaveProblem } from '../engine/protocol'
import { problems, type Control } from './en'

/** The words of the menu, of reports and news, and of what is about saves. */
export const en = {
  theme: 'Theme',
  themes: {
    book: 'Printout',
    terminal: 'Terminal',
    crt: 'CRT',
    editor: 'Editor',
    research: 'Paper',
    garden: 'Garden',
    toybox: 'Toy box',
    film: 'Film',
    random: 'Random',
  },
  look: 'Colours',
  numbers: 'Large numbers',
  notations: {
    short: 'Short',
    names: 'Names',
    scientific: 'Scientific',
    engineering: 'Engineering',
    letters: 'Letters',
  },
  tabs: { look: 'Look', sound: 'Sound', keys: 'Keys', save: 'Save', about: 'About' },
  keys: 'Keys',
  keysAbout: 'The rules of each game list its tools as well.',
  anywhere: 'Everywhere',
  global: [
    ['?', 'how to play'],
    ['[ ]', 'last or next page'],
    ['M', 'sound on or off'],
  ] as Control[],
  sound: 'Sound',
  music: 'Music',
  effects: 'Effects',
  silent: 'Silent mode mutes the game as well.',
  background: 'Music in the background',
  backgroundNote: 'It goes on while you are in another tab',
  story:
    'For everyone who is waiting for an answer: solve a few puzzles while your AI is still thinking. Or let the agents do it.',
  privacy: 'No ads, no tracking, no account. Your game stays in this browser.',
  source: 'Free and open source, under the MIT licence.',
  code: 'Source code',
  version: (number: number) => `Version ${number}`,
  commit: (short: string) => `The source code of this version, ${short}`,
  /** What a new version of the game brings. */
  news: {
    heading: 'What’s new',
    all: 'See what’s new',
    next: 'Next',
    done: 'Let’s play',
    /** For a theme that is shown in the news. */
    tryIt: 'Try it',
    back: 'Change back',
    page: (at: number, all: number) => `${at} of ${all}`,
  },
  report: {
    about:
      'This opens a form on GitHub, where you need an account. The page you are on and your save are filled in, so that others can see just what you see.',
    long: 'Your save is too long for a link, so it will be copied. Paste it into the form.',
    where: 'Page',
    version: 'Version',
    setup: 'Setup',
    go: 'Go to GitHub',
  },
  save: {
    heading: 'Your save',
    about: 'The game saves itself in this browser after every move.',
    copy: 'Copy save',
    paste: 'Paste a save here',
    load: 'Replace my game with this',
    refused: (problem: SaveProblem) => `Nothing was replaced: ${problems[problem]}.`,
    startOver: 'Start over…',
    confirm: 'Erase everything and start over',
    /** The copy in a file of the player's. */
    file: {
      why: 'Browsers forget things, though. Let the game keep a copy in a file of yours, and nothing gets lost.',
      create: 'Keep a copy in a file',
      choose: 'Use a file I have',
      kept: (file: string, at: string) => `Copied to ${file} every 30 seconds, last at ${at}.`,
      stop: 'Stop copying',
      asleep: (file: string) => `The browser wants you to allow ${file} once more.`,
      allow: 'Allow it',
      differs: (file: string) => `${file} holds another game. Nothing is copied until you choose.`,
      compare: 'Choose',
      lost: (file: string) =>
        `${file} is gone, or can’t be written. Your game is still safe in this browser.`,
      refused: (problem: SaveProblem | 'unusable') =>
        `That file wasn’t used: ${problem === 'unusable' ? 'the browser can’t write to it' : problems[problem]}.`,
      download: 'Download a copy',
      open: 'Open a copy…',
      suggest: 'Only this browser has your game. Keep a copy in a file?',
      later: 'Not now',
    },
    /** When the browser and the file disagree. */
    versus: {
      heading: 'Which game goes on?',
      about: (file: string) =>
        `This browser and ${file} hold different games. The one you don’t choose is replaced.`,
      here: 'In this browser',
      there: 'In the file',
      parameters: 'Parameters',
      version: 'Version',
      generation: 'Generation',
      open: 'Time played',
      at: 'Last played',
      keep: 'Go on with this one',
    },
  },
}

export type MenuWords = typeof en
