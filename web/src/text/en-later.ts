import type { Perk, SetView, Talent, Upgrade } from '../engine/protocol'
import { multiplies, type Effect } from './en'
import { count, duration, price, times } from './format'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)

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

/** The words for what comes much later, which are fetched with those pages. */
export const en = {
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
    peg: (number: number, disks: number[], lifted: boolean, goal: boolean) =>
      `Peg ${number}${goal ? ', the goal' : ''}, ${disks.length === 0 ? 'empty' : `disks ${disks.join(', ')} from the bottom`}${lifted ? ', top disk lifted' : ''}`,
    hint: { from: ', lift here next', to: ', drop here next' },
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
    sizes: { small: '4 × 4', medium: '6 × 6', large: '9 × 9' },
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
    allKnown: 'All learnt',
    forget: 'Unlearn everything',
    branches: [
      { name: 'Hand', about: 'For playing yourself' },
      { name: 'Machine', about: 'For letting it run' },
      { name: 'Binding', about: 'For a bit of both' },
    ],
    talent: talents,
  },
  volume: {
    about: 'Finish it to keep a perk for good, and play on with a twist.',
    acclaim: (have: number, needs: number) => `${count(have)} of ${count(needs)} acclaim`,
    pay: (pay: number) => `Everything pays ×${times(pay)}, thanks to earlier volumes.`,
    preview: 'What will I get?',
    done: 'You have finished this volume!',
    perk: 'Choose a perk. It stays for good.',
    noPerk: 'You have every perk there is.',
    twist: (pay: number) => `Choose a twist. That game pays ×${times(pay)}.`,
    current: 'Twist',
    yours: 'Perk',
    next: (pay: number) => `Everything pays ×${times(pay)} from then on.`,
    question: 'Start over? Only your pictures and perks stay.',
    cancel: 'Not yet',
    perks: {
      keepsakes: { name: 'Keepsakes', about: 'Tools stay at a new edition.' },
      openDoors: { name: 'Open doors', about: 'Every game is open from the start.' },
      masters: { name: 'Masters', about: 'Bots know every trick from day one.' },
      guild: { name: 'Guild', about: 'Room for four more bots in every crew.' },
      inForm: { name: 'In form', about: 'Focus never fades. Momentum is always full.' },
      renown: { name: 'Renown', about: 'Twice as much acclaim.' },
    } satisfies Record<Perk, { name: string; about: string }>,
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
}

export type Later = typeof en
