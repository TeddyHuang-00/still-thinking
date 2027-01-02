import type { SaveProblem } from '../../engine/protocol'
import { problems } from '.'

/** They are in two themes. */
const hosts = {
  whale: 'Whale',
  claudia: 'Claudia',
  gipity: 'Gipity',
  twin: 'Twin',
  wen: 'Miss Wen',
  moon: 'Moon',
  axe: 'Axe',
  fennec: 'Fennec',
  ernestine: 'Ernestine',
  sprout: 'Sprout',
  conch: 'Conch',
  gale: 'Gale',
  bunny: 'Bunny',
  woolly: 'Woolly',
  noodle: 'Noodle',
  callie: 'Callie',
}
const talk = { name: 'Talks', of: { chatty: 'Often', usual: 'Sometimes', quiet: 'Rarely' } }

/** The words of the menu, of reports and news, and of what is about saves. */
const words = {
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
    stream: 'Livestream',
    novel: 'Visual novel',
    random: 'Random',
  },
  look: 'Colours',
  /** What can be changed about each theme, and what its own panes are called. */
  looks: {
    book: {
      palettes: { light: 'Paper', dark: 'Screen' },
      options: {
        paper: { name: 'Pattern', of: { blank: 'Blank', dotted: 'Dotted', squared: 'Squared' } },
        holes: { name: 'Holes along the edges' },
      },
    },
    terminal: {
      palettes: { light: 'Light', dark: 'Dark' },
      options: {
        transparency: { name: 'Transparency' },
        background: { name: 'Background', of: { moving: 'Moving', still: 'Still', none: 'None' } },
        cursor: { name: 'Cursor', of: { block: 'Block', bar: 'Bar', underscore: 'Underline' } },
      },
    },
    crt: {
      palettes: { green: 'Green', amber: 'Amber' },
      options: {
        scanlines: { name: 'Scan lines' },
        corners: { name: 'Dark corners' },
        glow: { name: 'Glow' },
        cursor: { name: 'Cursor', of: { block: 'Block', bar: 'Bar', underscore: 'Underline' } },
      },
    },
    editor: {
      palettes: {
        light: 'Light',
        dark: 'Dark',
      },
      options: {
        style: { name: 'Style', of: { panels: 'Panels', islands: 'Islands' } },
        size: { name: 'Text size', of: { small: 'Small', medium: 'Medium', large: 'Large' } },
        numbers: { name: 'Line numbers' },
        cursor: { name: 'Cursor', of: { block: 'Block', bar: 'Bar', underscore: 'Underline' } },
      },
      panes: {
        explorer: 'Explorer',
        project: 'Project',
        shop: 'Extensions',
        plugins: 'Plugins',
        controls: 'Controls',
        agents: 'Agents',
        notes: 'Notes',
        terminal: 'Terminal',
        training: 'Training',
        skills: 'Skills',
        memory: 'Memory',
        handover: 'Handover',
      },
    },
    research: {
      palettes: { light: 'Light', dark: 'Dark' },
      options: {
        map: {
          name: 'Colour map',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Blues' },
        },
        curve: { name: 'Income curve' },
        lines: { name: 'Line numbers' },
      },
      panes: {
        figure: 'Figure',
        table: 'Table',
        lead: ': ',
        controls: 'Controls',
        shop: 'Tools and upgrades.',
        income: 'Income over the last minute.',
        time: 'Time (s)',
        keywords: 'Keywords: ',
        comma: ', ',
        /** What the reviewers say, one after the other. */
        verdicts: [
          'Under review.',
          'Reviewer 1: accept.',
          'Reviewer 2: strong reject.',
          'Rebuttal sent.',
          'Reviewer 2: weak reject.',
          'Reviewer 2: I still disagree, but fine.',
          'Accepted as a poster.',
        ],
        equal: '* You and your agents contributed equally.',
      },
    },
    garden: {
      palettes: { light: 'Day', dark: 'Night' },
      options: {
        season: {
          name: 'Season',
          of: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
        },
        breeze: { name: 'A light breeze' },
        words: { name: 'Plain words' },
      },
    },
    toybox: {
      palettes: { light: 'Daylight', dark: 'Lamplight' },
      options: {
        felt: {
          name: 'Felt',
          of: { green: 'Green', blue: 'Blue', red: 'Red', grey: 'Grey' },
        },
        wood: { name: 'Table', of: { oak: 'Oak', walnut: 'Walnut', white: 'White' } },
        words: { name: 'Plain words' },
      },
    },
    film: {
      palettes: { light: 'Light table', dark: 'Darkroom' },
      options: {
        style: { name: 'Film', of: { vivid: 'Vivid colour', mono: 'Black and white' } },
        leaks: { name: 'Light leaks' },
        words: { name: 'Plain words' },
      },
    },
    stream: {
      palettes: { light: 'Day', dark: 'Night' },
      options: {
        host: { name: 'Host', of: hosts },
        talk,
        ticker: { name: 'Ticker' },
      },
    },
    novel: {
      palettes: { light: 'Day', dark: 'Night' },
      options: {
        host: { name: 'Companion', of: hosts },
        talk,
        paper: { name: 'Paper', of: { solid: 'Solid', sheer: 'Sheer' } },
      },
    },
  },
  numbers: 'Large numbers',
  notations: {
    short: 'Short',
    names: 'Names',
    scientific: 'Scientific',
    engineering: 'Engineering',
    letters: 'Letters',
  },
  tabs: { look: 'Look', sound: 'Sound', keys: 'Keys', save: 'Save', about: 'About' },
  bindings: {
    standard: 'Default',
    custom: 'Custom',
    undo: 'Undo change',
    note: 'Select a key, then press its replacement. A preset replaces the whole layout.',
    vim: 'Vim adds H J K L for left, down, up and right. The arrows still work.',
    anywhere: 'Everywhere',
    help: 'How to play',
    previous: 'Previous page',
    next: 'Next page',
    sound: 'Toggle sound',
    movement: 'Movement',
    main: 'Main',
    extra: 'Extra',
    left: 'Left',
    down: 'Down',
    up: 'Up',
    right: 'Right',
    press: 'Press a key. Esc cancels.',
    blocked: 'Use a letter, number, symbol or arrow key.',
    used: 'Key already in use',
    other: 'another shortcut',
    swap: 'Swap keys',
    clear: 'Clear key',
    reset: 'Reset key',
    cancel: 'Cancel',
    empty: 'Unbound',
  },
  sound: 'Sound',
  music: 'Music',
  effects: 'Effects',
  silent: 'Silent mode mutes the game as well.',
  background: 'Music in the background',
  backgroundNote: 'It goes on while you are in another tab',
  story:
    'For everyone who is waiting for an answer: solve a few puzzles while your AI is still thinking. Or let the agents do it.',
  privacy:
    'No ads or tracking. No account needed to play. Your browser saves your progress locally.',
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
    tabs: { problem: 'A problem', idea: 'An idea', words: 'Better words' },
    problem:
      'GitHub will open a draft with the details below. You’ll need an account to submit it. Anyone can read the report once you post it.',
    include: 'Include my save',
    unavailable: 'Couldn’t read your save. You can still send the report without it.',
    long: 'Your save won’t fit in a link. Copy it here, then paste it into the form.',
    idea: 'What would make the game better? The GitHub form includes the page and version. You’ll need an account to post your idea publicly.',
    words:
      'Found an awkward phrase or a mistake? The GitHub form includes the details below. You’ll need an account to post your suggestion publicly.',
    /** In the list of languages */
    suggest: 'Something reads oddly?',
    language: 'Language',
    where: 'Page',
    version: 'Version',
    setup: 'Setup',
    go: 'Go to GitHub',
  },
  save: {
    heading: 'Your save',
    about: 'The game saves itself in this browser after every move.',
    copy: 'Copy save',
    review: 'Review save',
    paste: 'Paste a save here',
    load: 'Replace my game with this',
    refused: (problem: SaveProblem) => `Nothing was replaced: ${problems[problem]}.`,
    startOver: 'Start over…',
    confirm: 'Erase everything and start over',
    /** The copy in a file of the player's. */
    file: {
      why: 'Clearing browser data can erase your progress. Keep a spare copy in a file.',
      create: 'Keep a copy in a file',
      choose: 'Use a file I have',
      kept: (file: string, at: string) => `Copied to ${file} every 30 seconds, last at ${at}.`,
      linked: (file: string) => `Linked. ${file} gets a fresh copy every 30 seconds.`,
      stop: 'Stop copying',
      asleep: (file: string) => `The browser wants you to allow ${file} once more.`,
      allow: 'Allow it',
      differs: (file: string) => `${file} holds another game. Nothing is copied until you choose.`,
      compare: 'Choose',
      lost: (file: string) =>
        `${file} is gone, or can’t be written. Choose a file to resume backups.`,
      refused: (problem: SaveProblem | 'unusable') =>
        `That file wasn’t used: ${problem === 'unusable' ? 'the browser can’t write to it' : problems[problem]}.`,
      download: 'Download a copy',
      open: 'Open a copy…',
      suggest: 'Only this browser has your game. Keep a copy in a file?',
      later: 'Not now',
      manual:
        'This browser can’t stay linked to a save file. Download a fresh copy to include later moves.',
      restoreHere: 'Open a copy to compare both games, then choose which one to keep.',
      restoreLater:
        'To restore a copy, open it in Menu → Save. You can compare both games before choosing.',
      last: (at: string) => `Copy requested ${at}. Check your browser’s downloads for the file.`,
    },
    /** When the browser and the file disagree. */
    versus: {
      imported: 'Imported save',
      replace: 'Compare the two saves. Importing replaces the game in this browser.',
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

export type MenuWords = typeof words

export default words
