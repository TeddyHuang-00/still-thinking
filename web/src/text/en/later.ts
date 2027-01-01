import type {
  HookEffect,
  HookEvent,
  Perk,
  SetView,
  Skill,
  Style,
  Talent,
  Upgrade,
} from '../../engine/protocol'
import type { Play } from '../../engine/games'
import { multiplies, type Effect, type HowTo } from '.'
import { count, duration, price, times } from '../format'

type Set = SetView['set']

/** For what may have grown as far as it goes. */
const gains =
  (what: string): Effect =>
  (now, next) =>
    now === next ? `×${times(now)} ${what}` : multiplies(what)(now, next)

const talents: Record<Talent, { name: string; about: string }> = {
  streak: { name: 'Streak', about: 'Each streak point adds 5% to your earnings, up to ×2.' },
  rested: {
    name: 'Fresh context',
    about:
      'A minute after your last move, every 8 seconds of rest saves up 1 second of ×4 pay for you. Stores up to 1 hour.',
  },
  nerve: {
    name: 'try / catch',
    about: 'A mine takes only half the haul. Wins count twice for the streak.',
  },
  secondNature: {
    name: 'Retry',
    about: 'Fuses, hammers, breakpoints and the like work once more on each board.',
  },
  virtuoso: { name: 'Flow state', about: 'Your streak goes on up to ×3.' },
  momentum: { name: 'Warm cache', about: 'Left alone, agents work up to ×9 within 4 hours.' },
  nightShift: { name: 'Daemon', about: 'Agents work twice as long while you’re away.' },
  veterans: {
    name: 'Starter kit',
    about:
      'Start with the first four games open and at least two agents in each unlocked main game.',
  },
  foreman: {
    name: 'Auto-accept',
    about:
      'Buys upgrades automatically if each level costs at most 10% of your stock of each resource. Skips tools.',
  },
  longHaul: { name: 'Overnight run', about: 'The cache goes on warming up to ×13 within a day.' },
  apprentices: {
    name: 'Few-shot',
    about: 'Each win adds 1 hour of ×2.5 pay for that game’s agents. Stack up to 8 hours.',
  },
  sharedNotes: {
    name: 'Shared context',
    about: 'Your win also pays a minute of that game’s agents.',
  },
  rounds: {
    name: 'Context switch',
    about: 'After a win, your boards in all other games pay double until your next win.',
  },
  openLessons: { name: 'Transfer learning', about: 'Your win trains the agents of every game.' },
  duet: { name: 'Look, no hands', about: 'Your copilots earn full pay when they play alone.' },
  growth: {
    name: 'Auto-update',
    about: 'New boards take the best size there is. Pick another one, and it stays.',
  },
  bulk: {
    name: 'Accept all',
    about: 'Buy what you can in one click, tools first. Resources for queued tools are set aside.',
  },
  routine: {
    name: 'Settings sync',
    about: 'Your sizes, plugs and queue come back in every new version.',
  },
  finish: {
    name: 'Autocomplete',
    about: 'Helps with the last 20% as you play. Works on main games except 2048 and Snake.',
  },
  reflex: {
    name: 'Just in time',
    about: 'Starts a short Turbo where you play if it costs at most 10% of your charge.',
  },
  opening: {
    name: 'Boilerplate',
    about: 'Helps with the first 20% as you play. Works on main games except 2048 and Snake.',
  },
  balance: {
    name: 'Load balancer',
    about:
      'While you play, your boards get the first socket. The rest go to the crews that earn the most.',
  },
  printer: {
    name: 'Nightly builds',
    about:
      'While you’re away or after 10 idle minutes, a new version starts automatically if it at least doubles your parameters. Stops at the generation goal.',
  },
  curator: {
    name: 'Photographic memory',
    about: 'Memories come back by themselves, for up to half of your pixels.',
  },
  buyer: {
    name: 'Backlog',
    about: 'Auto-buys tools, cheapest first. Leaves resources set aside for queued tools.',
  },
  headStart: {
    name: 'Ready for review',
    about: 'After 10 minutes away, tries to get each main board to 60%. Skips 2048 and Snake.',
  },
  diploma: {
    name: 'Fine-tuning',
    about: 'Wins now give agents 2 hours at ×2.5 each, up to 16 hours in all.',
  },
}

/** The words for what comes much later, which are fetched with those pages. */
const words = {
  merge: {
    lastTile: 'The last tile stays. You need something to slide.',
    owed: (value: number) => ({
      label: `${price(value)} silicon to repay`,
      about:
        'You kept the silicon from the slide you undid. Merges on this board pay it back first.',
    }),
    highest: (tile: number) => `Highest tile: ${tile}`,
    stuck: 'No more slides.',
    newBoard: (ore: number) => `New board for ${price(ore)} sand`,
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
    playing: (moves: number, fewest: number) => `Moves ${count(moves)} · Target ${count(fewest)}`,
    done: (moves: number, fewest: number) =>
      moves < fewest
        ? `Beat the target of ${fewest} in ${moves} moves!`
        : moves === fewest
          ? `Perfect: done in ${moves} moves`
          : `Done in ${moves} moves. Perfect is ${fewest}.`,
    stamp: 'Stacked',
    newTower: 'New tower',
    disks: (height: number) => `${height} disks`,
    fewer: 'Fewer disks',
    more: 'More disks',
    undo: 'Undo',
    loose: (left: number) => (left === 1 ? '1 force push' : `${left} force pushes`),
    board: 'Tower of Hanoi',
    peg: (number: number, disks: number[], lifted: boolean, goal: boolean) =>
      `Peg ${number}${goal ? ', the goal' : ''}, ${disks.length === 0 ? 'empty' : `disks ${disks.join(', ')} from the bottom`}${lifted ? ', top disk lifted' : ''}`,
    hint: { from: ', lift here next', to: ', drop here next' },
  },
  snake: {
    fresh: 'Pick a direction to set off.',
    bites: (bites: number) => (bites === 1 ? '1 bite' : `${count(bites)} bites`),
    paused: 'Paused. Steer into a free square to resume.',
    braked: 'Phew! Pick a way out.',
    shed: 'Tail optional. Snacks mandatory. Pick a direction!',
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
    playing: (empty: number) => (empty === 1 ? '1 cell left' : `${empty} cells left`),
    slips: (slips: number, most: number) => `${slips} of ${most} mistakes`,
    won: 'Solved!',
    lost: 'Too many mistakes. What you wrote still pays a little.',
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
      stamp: (left: number) => `All (${left})`,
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
    playing: (dry: number, turns: number, fewest: number) =>
      `${dry} to go · Turns ${count(turns)} · Target ${count(fewest)}`,
    done: (turns: number, fewest: number) =>
      turns < fewest
        ? `Done in ${turns} turns instead of ${fewest}!`
        : turns === fewest
          ? `Perfect: done in ${turns} turns`
          : `Done in ${turns} turns. Perfect is ${fewest}.`,
    stamp: 'Online',
    newBoard: 'New board',
    size: 'Board size',
    sizes: { small: '5 × 5', medium: '7 × 9', large: '9 × 11', huge: '11 × 15' },
    tool: 'Tool',
    tools: { right: 'Right', left: 'Left', rubber: (left: number) => `Adapter (${left})` },
    board: (width: number, height: number) => `Pipes, ${width} by ${height}`,
    sides: ['up', 'right', 'down', 'left'],
    leads: (sides: string[]) => `leads ${sides.join(', ')}`,
    rubber: 'adapter',
    dry: 'dry',
    wet: 'has water',
    cell: (row: number, column: number, pipe: string, state: string) =>
      `Row ${row}, column ${column}, ${pipe}, ${state}`,
  },
  nonogram: {
    unmark: 'Cross it out again to remove your mark.',
    playing: (left: number) => `${left} to paint`,
    unsure: 'Some clues are missing',
    slips: (slips: number, most: number) => `${slips} of ${most} mistakes`,
    won: 'Painted!',
    lost: 'Too many mistakes. What you painted still pays a little.',
    stamp: 'Developed',
    hung: 'Remembered',
    newBoard: 'New picture',
    newPicture: 'Paint the memory',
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
  arrows: {
    playing: (left: number, chain: number) =>
      `${left === 1 ? '1 arrow' : `${left} arrows`} left${chain > 1 ? ` · chain of ${chain}` : ''}`,
    bumped: 'Something is in the way.',
    done: (longest: number) => `All gone! Longest chain: ${longest}`,
    stamp: 'Cleared',
    newBoard: 'New board',
    size: 'Board size',
    sizes: { small: '5 × 5', medium: '7 × 8', large: '9 × 11', huge: '12 × 15' },
    tool: 'Tool',
    tools: { launch: 'Send off', force: (left: number) => `Override (${left})` },
    board: (width: number, height: number) => `Arrows, ${width} by ${height}`,
    headings: { up: 'up', right: 'right', down: 'down', left: 'left' },
    arrow: (heading: string, row: number, column: number, notes: string[]) =>
      `Points ${heading}, row ${row}, column ${column}${notes.map((note) => `, ${note}`).join('')}`,
    free: 'the way is clear',
    link: 'carries on the chain',
    tied: 'tied to another',
  },
  password: {
    /** How many of the slots are still empty. */
    pick: (empty: number, slots: number) =>
      empty === slots
        ? `Pick ${slots} different games, one for each slot`
        : empty === 1
          ? 'Pick one more game'
          : `Pick ${empty} more games`,
    ready: 'That might be it. Try it!',
    /** How many games haven’t won yet. */
    waiting: (left: number) =>
      left === 0
        ? 'All won. What does the lock say?'
        : left === 1
          ? '1 win to go. Open the board and help!'
          : `${left} wins to go. Open a board and help!`,
    answer: (right: number, near: number) =>
      right + near === 0
        ? 'None of them is in the password. That helps, too.'
        : `${right} in the right slot, ${near} in the wrong one`,
    takes: (slots: number) => `It takes ${slots} different games.`,
    tried: 'You have tried that one already.',
    opened: (guesses: number) =>
      guesses === 1 ? 'Open after 1 guess. Pure skill!' : `Open after ${guesses} guesses!`,
    stamp: 'Open',
    try: 'Try it',
    next: 'Next lock',
    slots: 'Your guess',
    slot: (number: number, game: string) => `Slot ${number}: ${game}`,
    sticky: (number: number, game: string) => `Slot ${number}: ${game}, says the sticky note`,
    out: (game: string, slot: number) => `${game}, not in slot ${slot}`,
    empty: 'empty',
    help: (game: string) => `${game}, no win yet. Open the board`,
    won: (game: string) => `${game}, won`,
    shelf: 'Games',
    past: 'Earlier guesses',
    guess: (games: string[], right: number, near: number) =>
      `${games.join(', ')}: ${right} in the right slot, ${near} in the wrong one`,
    legend: { right: 'right slot', near: 'wrong slot' },
    fill: 'Autofill',
    left: (codes: number) => ({
      label: codes === 1 ? '1 code left' : `${count(codes)} codes left`,
      about: 'These combinations still fit every clue. One of them opens the lock.',
    }),
    inside: (moves: number) => ({
      label: `Inside: ${count(moves)} moves`,
      about:
        'If your next guess opens the lock, every agent of its games makes this many moves at once.',
    }),
    breaker: 'Codebreaker',
    skills: {
      careless: 'Remembers its last two guesses. Sudoku research would help.',
      careful: 'Remembers every guess. Sudoku research would help it think ahead.',
      clever: 'Remembers every guess, and thinks ahead.',
    } satisfies Record<Skill, string>,
    par: (guesses: number) => ({
      label: `Par: ${guesses} guesses`,
      about:
        'Fewer guesses mean more behind the lock, up to twice as much. More mean less, down to half.',
    }),
    alone: {
      label: 'No help: ×4',
      about:
        'Crack a lock before the codebreaker tries anything on it, and there is four times as much behind it.',
    },
    behind: 'Behind the lock',
    wants: {
      win: 'The password needs one win from here',
      merge: (tile: number) => `The password needs a tile of ${tile} or more`,
      snake: (bites: number) =>
        bites === 1 ? 'The password needs one more bite' : `The password needs ${bites} more bites`,
      won: 'The password already has its win from here',
      idle: 'The password needs nothing from here',
    },
  },
  reversi: {
    yours: 'Your move',
    duel: (version: number) => `Version ${version} plays version ${version - 1}. Join in any time.`,
    thinking: (version: number) => `Version ${version} is still thinking`,
    /** Who couldn't move, so that the other goes again. */
    passed: (version: number) => `Version ${version} can’t move. Your move again.`,
    stuck: (version: number) => `You can’t move. Version ${version} goes again.`,
    won: (yours: number, theirs: number) => `${yours} to ${theirs}. You win!`,
    lost: (yours: number, theirs: number) =>
      `${yours} to ${theirs}. They don’t make them like that any more.`,
    drawn: (each: number) => `${each} each. Nobody wins, and nobody minds.`,
    stamps: { won: 'Won', lost: 'Lost', drawn: 'Draw' },
    next: 'Next board',
    undo: (left: number) => `Undo (${left})`,
    hinted: (square: string) => `${square}, as this version would`,
    you: 'your disc',
    them: 'their disc',
    empty: 'empty',
    turns: (discs: number) => (discs === 1 ? 'turns over 1 disc' : `turns over ${discs} discs`),
    score: (yours: number, theirs: number) =>
      `${yours === 1 ? '1 disc is' : `${yours} discs are`} yours, ${theirs} ${theirs === 1 ? 'is' : 'are'} theirs`,
    plays: (version: number) => `Version ${version} plays`,
    styles: {
      any: 'Puts its discs wherever there is room.',
      many: 'Always turns over as many as it can.',
      corners: 'Loves corners. Nobody ever takes them back.',
      ahead: 'Thinks a few moves ahead.',
    } satisfies Record<Style, string>,
    opponent: 'Opponent',
    tally: (won: number, played: number) => `Won ${count(won)} of ${count(played)}`,
    worth: 'Each disc is worth a second of the opponent’s work',
    about:
      'Win and every square pays, even empty squares. Draw or lose and you still get paid for your discs.',
    prize: (version: number) => `Version ${version} hands over`,
  },
  life: {
    empty: 'Nothing lives here unless you put it there.',
    left: (cells: number) => `Start now or add ${cells} more ${cells === 1 ? 'cell' : 'cells'}.`,
    ready: 'All of them placed. Let them live!',
    running: (step: number, of: number, alive: number) => `Step ${step} of ${of}, ${alive} alive`,
    over: (alive: number, steps: number) =>
      alive === 0 ? 'Nobody made it.' : `${alive} alive after ${steps} steps`,
    start: 'Let them live',
    stop: 'Stop',
    edit: 'Back to the start',
    clear: 'Clear',
    again: 'Current crew',
    hire: 'Hire these instead',
    hired: 'On the job!',
    noCrew: 'No survivors',
    cell: (game: string) => `a cell of ${game}`,
    empties: 'empty',
    colours: 'Colour of the next cell',
    gardener: {
      label: 'Gardener',
      about: 'Takes the crew at work, moves or adds a cell or two, and hopes.',
    },
    seeds: (cells: number, more?: number) => ({
      label: `Cells: ${cells}`,
      about: more
        ? `Have ${more} of them alive in the end, and you may place one more.`
        : 'You may not place any more than that. They need the room.',
    }),
    hand: (percent: number) => ({
      label: `A survivor: +${times(percent)}%`,
      about: `Each cell at work boosts its game’s agent earnings by ${times(percent)}%. A crew at least as big as the current one takes over automatically. You can hire a smaller crew yourself.`,
    }),
    work: 'At work',
    nobody: 'Nobody yet.',
    cells: (cells: number) => (cells === 1 ? '1 cell' : `${cells} cells`),
    more: (percent: number) => `+${times(percent)}%`,
    best: (alive: number) => `Most that ever lived: ${alive}`,
  },
  hooks: {
    heading: 'Hooks',
    about: 'What one hook does can set off the next one.',
    title: (hook: number) => `Hook ${hook}`,
    when: 'When',
    then: 'then',
    event: 'What happens',
    effect: 'What to do',
    game: 'Game',
    events: {
      win: 'you win at',
      clock: 'ten minutes pass',
      crew: 'agents win at',
      streak: 'you win five in a row',
      surge: 'a turbo starts',
      bought: 'something is bought',
      back: 'you come back',
      edition: 'a new version starts',
    } satisfies Record<HookEvent, string>,
    effects: {
      solve: 'solve a board of',
      work: 'rush the agents of',
      surge: 'turbo',
      buy: 'buy what I can afford',
      focus: 'refresh my context',
      edition: 'train a new version',
    } satisfies Record<HookEffect, string>,
    /** What a hook brings, as seconds or as a share of the pay. */
    brings: {
      solve: (amount: number) => `for ×${times(amount)} of the pay`,
      work: (seconds: number) => `${duration(seconds)} of work at once`,
      surge: (seconds: number) => `for ${duration(seconds)}`,
      buy: () => 'cheapest first',
      focus: (seconds: number) => `${duration(seconds)} of fresh context`,
      edition: () => 'once that doubles your parameters',
    } satisfies Record<HookEffect, (amount: number) => string>,
    hourly: 'for each hour away',
    next: (hook: number, relay: number) => `sets off hook ${hook}, +${times(relay * 100)}%`,
    rest: (seconds: number) => `rests for ${duration(seconds)}`,
    unknown: 'This one has to be learnt again first.',
    write: 'Write a hook',
    free: (hooks: number) => `${hooks} left`,
    full: 'Your hooks have to learn one more thing first.',
    remove: (hook: number) => `Remove hook ${hook}`,
  },
  main: {
    heading: 'Pipeline',
    about: (strength: number) =>
      `Each agent upstream adds ${times(strength * 100)}% to the games after it.`,
    pay: (pay: number) => `Pay ×${times(pay)}`,
    upstream: (bots: number) => (bots === 1 ? '1 agent upstream' : `${bots} agents upstream`),
    up: (game: string) => `Move ${game} upstream`,
    down: (game: string) => `Move ${game} downstream`,
    off: (game: string) => `Take ${game} out of the pipeline`,
    connect: 'Connect',
  },
  research: {
    heading: 'Research',
    about: 'Tokens spent here help every game.',
    branches: [
      { name: 'Reasoning', upgrades: ['studyLines', 'studyPairs', 'studyWings'] },
      { name: 'Interface', upgrades: ['studyPractice', 'studyTempo'] },
      { name: 'Scale', upgrades: ['studyOffices', 'studyShifts'] },
      { name: 'Theory', upgrades: ['studyReviews'] },
    ] as { name: string; upgrades: Upgrade[] }[],
    done: 'Done',
    after: (name: string) => `After ${name}`,
  },
  progress: {
    acclaim: (points: number, pay: number) =>
      points === 0
        ? 'No parameters yet.'
        : `Parameters: ${count(points)}. Everything pays ×${times(pay)}.`,
    about: 'Start afresh to turn all you have earned into parameters, and spend them on skills.',
    next: 'Progress to the next one',
    /** Without the name of a game that the player hasn't met. */
    opening: (game: string | undefined, at: number) =>
      `${game ?? 'Something new'} opens at ${count(at)} parameters.`,
    gain: (points: number) => `${count(points)} ready`,
    question: (gain: string, tools: string) =>
      `Start afresh for ${gain}? Stock, agents and upgrades reset to their starting levels. You keep your skills. ${tools}`,
    tools: {
      discount: 'You can buy back tools at a discount.',
      free: 'You can reclaim tools for free.',
      keep: 'You keep your tools.',
    },
    coming: 'New next time',
    cancel: 'Not yet',
    talents: 'Skills',
    unspent: (points: number) => `${count(points)} to spend`,
    price: (points: number) => (points === 1 ? '1 parameter' : `${count(points)} parameters`),
    known: 'Learnt',
    on: 'On',
    off: 'Off',
    learnAll: 'Learn all of these',
    allKnown: 'All learnt',
    forget: 'Unlearn everything',
    refund: (price: string, repeat: boolean) =>
      `Unlearn all skills and clear their built-up bonuses? You’ll get ${price} back. ${repeat ? 'You can reset again anytime.' : 'You can do this once per version.'}`,
    /** The first one is for everybody. */
    branches: [
      { name: 'Tooling', about: 'Fewer clicks, however you play' },
      { name: 'Manual', about: 'For playing yourself' },
      { name: 'Autopilot', about: 'For letting it run' },
      { name: 'Pair programming', about: 'For a bit of both' },
    ],
    talent: talents,
  },
  /** Told once, after the first handover, and in one line from then on. */
  edge: {
    heading: 'This is as far as it goes, for now',
    body: 'There is no new game after this one yet. From here on, generations take longer and longer, on purpose, while more is being made. Take your time, nothing here runs out.',
    how: 'To hear about it: on GitHub, choose Watch, Custom, Releases. A star helps others find the game.',
    open: 'Open GitHub',
    close: 'Keep going',
    slow: 'Slow on purpose. More is on the way.',
    more: 'Watch for updates',
  },
  volume: {
    about: 'It passes one trait on for good, and leaves one bug behind.',
    acclaim: (have: number, needs: number) => `${count(have)} of ${count(needs)} parameters`,
    pay: (pay: number) => `Everything pays ×${times(pay)}, thanks to earlier generations.`,
    preview: 'What will be passed on?',
    done: 'This generation has done its part.',
    perk: 'Choose what the next one inherits. It stays for good.',
    noPerk: 'There is nothing left to inherit.',
    twist: (pay: number, later: number) =>
      `Choose a bug to leave in. Nobody will ever fix it. Its game pays ×${times(pay)} until the next bug, then ×${times(later)}.`,
    noTwist: 'Every game has its bug. There is nothing left to break.',
    born: 'What it was born with',
    current: 'Bug',
    yours: 'Inherits',
    next: (pay: number) => `Everything pays ×${times(pay)} from then on.`,
    reset: 'Hand over? Stock, upgrades, agents and tools start over. Skills and parameters reset.',
    stays: 'Memories, stickers, traits and bugs stay.',
    cancel: 'Not yet',
    perks: {
      keepsakes: { name: 'Checkpoint', about: 'Tools stay with every new version.' },
      openDoors: { name: 'Root access', about: 'Every game is open from the start.' },
      masters: { name: 'Pretrained', about: 'Agents know every trick from day one.' },
      guild: { name: 'Scale out', about: 'Room for four more agents in every game.' },
      inForm: { name: 'Always on', about: 'Context stays fresh, and the cache stays warm.' },
      renown: { name: 'Overparameterized', about: 'Twice as many parameters.' },
      echo: { name: 'Recursion', about: 'Hooks may go round in circles, twice.' },
    } satisfies Record<Perk, { name: string; about: string }>,
  },
  gallery: {
    heading: 'Memory',
    about: 'Recall a picture, then paint it or leave it to an agent. It stays for good.',
    next: 'Next memory',
    of: (set: string) => `of ${set}`,
    easel: 'Coming back',
    empty: 'Forgotten',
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
        effect: gains('from all agents'),
        all: 'two more agents in every game.',
        pictures: ['Apple', 'Fir', 'Tulip', 'Butterfly', 'Cactus', 'Acorn'],
      },
      animals: {
        name: 'Animals',
        effect: gains('speed for copilots'),
        all: 'tools that run out work once more on each board.',
        pictures: ['Cat', 'Rabbit', 'Duck', 'Owl', 'Frog', 'Elephant'],
      },
      sea: {
        name: 'Sea',
        effect: (now, next) =>
          now === 0
            ? `Agents go on for ${duration(next)} longer while you’re away`
            : `Agents go on for ${duration(now)}${now === next ? '' : ` → ${duration(next)}`} longer while you’re away`,
        all: 'your agents never stop.',
        pictures: ['Fish', 'Whale', 'Crab', 'Octopus', 'Anchor', 'Sailing boat'],
      },
      sky: {
        name: 'Sky',
        effect: gains('from every parameter'),
        all: 'what you earn counts twice for parameters.',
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
  /** The first game brings its own along. */
  howTo: {
    merge: {
      cards: [
        'Slide the whole board. A new board costs sand.',
        'Equal tiles merge and earn silicon. Bigger tiles pay much more.',
        (goal) => `Each new high on this board from ${goal} up counts as a win. Keep going!`,
      ],
      mouse: [['Drag', 'slide']],
      keys: [
        ['←↑↓→ / WASD', 'slide'],
        ['N', 'new board'],
      ],
      touch: [['Swipe', 'slide']],
    },
    tower: {
      cards: [
        'Move the tower to the marked peg, largest disk at the bottom.',
        'Lift from the top. Land on an empty peg or a larger disk, unless a tool lets you bend the rules.',
        'Fewer moves pay more chips. Go past the target and you can still finish.',
      ],
      mouse: [['Click or drag', 'lift, then drop']],
      keys: [
        ['digits', 'lift or drop, by peg'],
        ['N', 'new tower'],
      ],
      touch: [['Tap or drag', 'lift, then drop']],
    },
    snake: {
      cards: [
        'Steer to start. With My pace, each move is yours. No U-turns.',
        'Eat to grow and earn more charge. Dodge your body and any solid walls. You keep the charge if you crash.',
        (goal) => `Every ${goal} bites in one run count as a win. Fill the court for another!`,
      ],
      mouse: [
        ['Drag', 'steer'],
        ['Click', 'pause or restart after a run'],
      ],
      keys: [
        ['←↑↓→ / WASD', 'steer'],
        ['Space', 'pause or restart after a run'],
        ['N', 'new run'],
      ],
      touch: [
        ['Swipe', 'steer'],
        ['Tap', 'pause or restart after a run'],
      ],
    },
    sudoku: {
      cards: [
        'Fill each row and column with one of each digit.',
        'Each box needs one of each, too. Pick an empty cell, then a digit.',
        'Three mistakes end the grid. Erased ones don’t count. You can solve it without guessing.',
      ],
      mouse: [['Click', 'pick a cell']],
      keys: [
        ['←↑↓→', 'move'],
        ['digits', 'write'],
        ['N', 'new grid'],
      ],
      touch: [['Tap', 'pick a cell, then a digit']],
    },
    pipes: {
      cards: [
        'Turn tiles to carry water from the source to every tile.',
        'Join matching ends. Start at the top or bottom, where pipes have nowhere else to go.',
        'Finish in fewer turns for a bigger payout.',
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
        'Read the clues in order. Each number is the length of a painted block.',
        'Leave at least one gap between blocks. Crosses are optional. Cross a square again to erase your mark.',
        'Three wrong fills end the picture. Erased mistakes don’t count.',
      ],
      mouse: [
        ['Click or drag', 'use selected tool'],
        ['Right-click', 'swap paint and cross for one move'],
      ],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'use selected tool'],
        ['X', 'toggle a cross'],
        ['N', 'new picture'],
      ],
      touch: [
        ['Tap', 'use selected tool'],
        ['Hold', 'swap paint and cross for one move'],
      ],
    },
    arrows: {
      cards: [
        'Send every arrow off the board. Follow the direction of its tip.',
        'Clear the path first. A blocked launch can break your chain.',
        'Launch an arrow you just freed to keep the chain going. Each link pays more.',
      ],
      mouse: [['Click', 'send off']],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'send off'],
        ['N', 'new board'],
      ],
      touch: [['Tap', 'send off']],
    },
    password: {
      cards: [
        'Guess the games in order, one per slot, no repeats. Crack the lock and those games’ agents get a burst of work done.',
        'Submit your guess. Each game you picked now needs one win. Let an agent do it or open the board and beat them to it.',
        'The lock counts games in the right slot and games that belong elsewhere. Which ones? Nice try.',
      ],
      mouse: [
        ['Click', 'pick a slot, then a game'],
        ['Drag', 'move a game'],
        ['Click a board', 'open it and win it yourself'],
      ],
      keys: [
        ['digits', 'put in a game'],
        ['←→', 'pick a slot'],
        ['Enter', 'try it'],
        ['Backspace / Del', 'remove a game'],
        ['N', 'next lock after a win'],
      ],
      touch: [
        ['Tap', 'pick a slot, then a game'],
        ['Tap a board', 'open it and win it yourself'],
      ],
    },
    reversi: {
      cards: [
        'Trap one or more of their discs between your new disc and one of yours. Straight lines only. Diagonals count!',
        'Flip every disc you trap. No legal move? You pass automatically. When neither side can move, whoever has more discs wins.',
        'Each of your discs pays a second of your opponent’s work. Win and you get the whole board, empty squares and all.',
      ],
      mouse: [
        ['Click', 'put a disc'],
        ['Hover', 'see what turns over'],
      ],
      keys: [
        ['←↑↓→', 'move'],
        ['Enter', 'put a disc'],
        ['N', 'next board'],
      ],
      touch: [['Tap', 'put a disc']],
    },
    life: {
      cards: [
        'Start with one or more cells. Use the same colour again to remove a cell, or another to repaint it.',
        'A cell survives with two or three neighbours. Any fewer and it dies of boredom. Any more and it suffocates. Exactly three bring an empty square to life.',
        'After 100 steps, survivors can boost their games’ agents. Match or beat the crew at work and they’re hired on the spot.',
      ],
      mouse: [['Click', 'place, recolour or remove a cell. During a run, return to the start']],
      keys: [
        ['←↑↓→', 'move'],
        ['digits', 'pick a colour'],
        ['Enter', 'place, recolour or remove a cell. During a run, return to the start'],
        ['S', 'let them live, or stop'],
      ],
      touch: [['Tap', 'place, recolour or remove a cell. During a run, return to the start']],
    },
  } satisfies Record<Exclude<Play, 'mines'>, HowTo>,
}

export type Later = typeof words

export default words
