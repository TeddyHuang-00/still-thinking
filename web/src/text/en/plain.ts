import type { Plain } from '../plain'
import { multiplies, type Effect } from '.'
import { count, duration, times } from '../format'

const robot = { name: 'Get a robot' }
const next = { name: 'Non-stop' }
/** For upgrades whose every level is different. */
const levels =
  (...each: string[]): Effect =>
  (now) =>
    each[now] ?? ''

/** English for those who have never written a line of code. */
const words: Plain = {
  words: [
    [/You can do this once per version\./g, 'You can do this once per round.'],
    [/\ban agent\b/g, 'a robot'],
    [/\bagent/g, 'robot'],
    [/\bAgent/g, 'Robot'],
    [/\bcopilot/g, 'helper'],
    [/\bCopilot/g, 'Helper'],
    [/\bhook/g, 'routine'],
    [/\bHook/g, 'Routine'],
    [/\bpipeline/g, 'assembly line'],
    [/\bPipeline/g, 'Assembly line'],
    [/\bparameter/g, 'point'],
    [/\bParameter/g, 'Point'],
    [/\btoken/g, 'idea'],
    [/\bToken/g, 'Idea'],
    [/\bbandwidth/g, 'water'],
    [/\bBandwidth/g, 'Water'],
    [/\bFab\b/g, 'Factory'],
    [/\bSwitchboard\b/g, 'Pump house'],
    [/\blast version’s\b/g, 'last round’s'],
    [/\bversion (\d+)/g, 'the robot from round $1'],
    [/\bVersion (\d+)/g, 'The robot from round $1'],
  ],
  text: {
    steps: {
      page: 'Progress',
      edition: (number) => `Round ${number}`,
      newEdition: 'Start a new round',
    },
    stock: { flow: 'Water' },
    shop: {
      buyAll: (things) => `Buy all (${things})`,
      upgrades: {
        minesCrew: robot,
        mergeCrew: robot,
        towerCrew: robot,
        snakeCrew: robot,
        sudokuCrew: robot,
        pipesCrew: robot,
        nonogramCrew: robot,
        arrowsCrew: robot,
        minesNext: next,
        mergeNext: next,
        towerNext: next,
        snakeNext: next,
        sudokuNext: next,
        pipesNext: next,
        nonogramNext: next,
        arrowsNext: next,
        mergeRescue: { name: 'Spring clean' },
        towerGrip: { name: 'Strong grip' },
        towerLoose: { name: 'Bend the rules' },
        snakeYield: { name: 'Bigger batteries' },
        snakeBrake: { name: 'Brakes' },
        snakeSkin: { name: 'Thick skin' },
        snakeOpen: { name: 'Open walls' },
        snakeReach: { name: 'Long tongue' },
        nights: { name: 'Night shift' },
        overtime: { name: 'Fresh batteries' },
        calendar: { name: 'Golden age' },
        habits: {
          name: 'Packed bag',
          tip: 'Each round now gets your tools back as soon as there is enough. This one stays for good.',
        },
        sudokuYield: { name: 'Brighter ideas' },
        sudokuLast: { name: 'Last gap' },
        sudokuDominoes: { name: 'Dominoes' },
        sudokuStamp: { name: 'Rubber stamp' },
        studyLines: { name: 'Focus' },
        studyPairs: { name: 'Second thoughts' },
        studyWings: { name: 'Far sight' },
        studyPractice: { name: 'Nimble fingers' },
        studyTempo: { name: 'Quick helpers' },
        studyOffices: { name: 'Many hands' },
        studyShifts: { name: 'Well oiled' },
        studyReviews: { name: 'Lessons learnt' },
        pipesTurn: { name: 'Both ways' },
        pipesSnug: { name: 'Snug fit' },
        pipesWorks: {
          name: 'Larger waterworks',
          tip: (at) => `Pick the size ${at}. Large boards pay far more.`,
        },
        pipesThrift: { name: 'Light touch' },
        pipesPressure: { name: 'Flood' },
        nonogramYield: { name: 'Finer brushes' },
        nonogramLines: { name: 'Full lines' },
        nonogramRunning: { name: 'Running paint' },
        nonogramStart: { name: 'First strokes' },
        arrowsYield: { name: 'Louder signals' },
        arrowsTrace: { name: 'Clear view' },
        arrowsFlush: { name: 'All together' },
        arrowsGrace: { name: 'Free misses' },
        arrowsChain: { name: 'Longer chains' },
        arrowsBuffer: { name: 'Second chance' },
        arrowsForce: { name: 'Push' },
        hookEffects: {
          name: 'New tricks',
          effect: levels(
            'Routines can put robots to work overtime',
            'Routines can start a turbo',
            'Routines can go shopping',
            'Routines can freshen you up',
            'Routines can start a new round',
          ),
        },
        hookEvents: {
          name: 'Keen ears',
          effect: levels(
            'Routines notice when robots win',
            'Routines notice five wins in a row',
            'Routines notice a turbo',
            'Routines notice what is bought',
            'Routines notice when you come back',
            'Routines notice a new round',
          ),
        },
        hookGain: { effect: multiplies('for every routine') },
        hookRelay: { name: 'Domino effect' },
        mainStrength: { name: 'Teamwork' },
        reversiDesk: { effect: () => 'Pays in what the last round made' },
        reversiHint: { effect: () => 'Shows where your robot would go' },
        reversiCorner: {
          tip: 'Nobody can ever turn over a corner. The robot from last round calls it cheating. You call it experience.',
        },
        reversiHelper: { effect: () => 'Your robot plays by itself' },
      },
    },
    bots: {
      momentum: (multiplier) => `Warmed up ×${times(multiplier)}`,
      trained: (seconds) => `Taught by you for ${duration(seconds)}`,
    },
    power: { balanced: 'Goes wherever it earns the most' },
    chips: {
      focus: (seconds) => ({
        label: `Well rested ${duration(seconds)}`,
        about: 'You had a good break. Your boards pay ×4 for this long.',
      }),
      twist: (name, about) => ({ label: `Quirk: ${name}`, about }),
      grace: (taps) => ({
        label: taps === 1 ? '1 free miss' : `${taps} free misses`,
        about: 'Blocked arrows you can still tap without breaking your chain.',
      }),
      solved: (boards) => ({
        label: `${count(boards)} solved`,
        about: 'Boards cleared across all rounds, including clears by your helper.',
      }),
      brakes: (stops) => ({
        label: stops === 1 ? '1 brake' : `${stops} brakes`,
        about: 'Stops left before a crash. You get them back each run.',
      }),
      skins: (skins) => ({
        label: skins === 1 ? '1 spare life' : `${skins} spare lives`,
        about:
          'Recoveries left this run. You shed enough tail to get moving again. Each bite pays the same.',
      }),
    },
    away: {
      versions: (versions) =>
        versions === 1
          ? 'A new round has started meanwhile.'
          : `${versions} new rounds have started meanwhile.`,
    },
    twists: {
      mines: { name: 'No edges' },
      merge: { name: 'Two by two' },
      tower: { name: 'Short steps' },
      snake: { name: 'Turnabout' },
      sudoku: { name: 'One more rule' },
      pipes: { name: 'Round the back' },
      nonogram: { name: 'Lost clues' },
      arrows: { name: 'Best friends' },
    },
  },
  later: {
    reversi: {
      hinted: (square) => `${square}, as your robot would`,
      duel: (version) =>
        `The robot from round ${version} plays the one from round ${version - 1}. Join in any time.`,
    },
    tower: { loose: (left) => (left === 1 ? 'Bend 1 rule' : `Bend ${left} rules`) },
    arrows: { tools: { force: (left) => `Push (${left})` } },
    hooks: {
      events: { edition: 'a new round starts' },
      effects: { focus: 'freshen me up', edition: 'start a new round' },
      brings: { focus: (seconds) => `well rested for ${duration(seconds)}` },
      write: 'Add a routine',
    },
    research: {
      branches: { 0: { name: 'Thinking' }, 1: { name: 'Touch' }, 2: { name: 'Robots' } },
    },
    progress: {
      branches: {
        0: { name: 'Comfort' },
        1: { name: 'By hand' },
        2: { name: 'Hands off' },
        3: { name: 'Side by side' },
      },
      talent: {
        rested: { name: 'Well rested' },
        nerve: { name: 'Safety net' },
        secondNature: {
          name: 'Once more',
          about: 'Fuses, hammers, brakes and the like work once more on each board.',
        },
        virtuoso: { name: 'In the zone' },
        momentum: { name: 'Warming up' },
        nightShift: { name: 'Night owls' },
        foreman: { name: 'Pocket money' },
        longHaul: {
          name: 'All-nighter',
          about: 'Robots go on warming up to ×13 within a day.',
        },
        apprentices: { name: 'Lead by example' },
        sharedNotes: { name: 'Shared notes' },
        rounds: { name: 'Change of scene' },
        openLessons: { name: 'Open lessons', about: 'Your win teaches the robots of every game.' },
        growth: { name: 'Moving up' },
        bulk: { name: 'Buy all' },
        routine: {
          name: 'The usual',
          about: 'Your sizes, plugs and queue come back in every new round.',
        },
        finish: { name: 'Home stretch' },
        reflex: { name: 'Quick spark' },
        opening: { name: 'Running start' },
        balance: { name: 'Good sense' },
        printer: {
          name: 'In your sleep',
          about:
            'While you’re away or after 10 idle minutes, a new round starts automatically if it at least doubles your points. Stops at the generation goal.',
        },
        buyer: { name: 'Shopping spree' },
        headStart: { name: 'Welcome back' },
        diploma: { name: 'Lasting lessons' },
      },
    },
    volume: {
      about: 'It passes one trait on for good, and leaves one quirk behind.',
      twist: (pay, later) =>
        `Choose a quirk to pass on. It never goes away. Its game pays ×${times(pay)} until the next quirk, then ×${times(later)}.`,
      noTwist: 'Every game has its quirk. It can’t get any odder.',
      stays: 'Memories, stickers, traits and quirks stay.',
      current: 'Quirk',
      perks: {
        keepsakes: { name: 'Keepsakes', about: 'Tools stay with every new round.' },
        openDoors: { name: 'Open doors' },
        masters: { name: 'Born masters' },
        guild: { name: 'Bigger crews' },
        inForm: { name: 'In top form', about: 'You stay well rested, and robots stay warmed up.' },
        renown: { name: 'Double the fame' },
        echo: { name: 'Echo' },
      },
    },
  },
  album: {
    stamps: {
      myMachine: { how: 'Get a robot.' },
      shipIt: { how: 'Start a new round.' },
      speedrun: { how: 'Finish a round within ten minutes.' },
      allOfThem: { how: 'Solve seven games in one round.' },
      ifThisThenThat: { how: 'Add a routine.' },
      boomer: { how: 'Win at Reversi against the robots from your last round.' },
      groundhogDay: { how: 'Start 100 new rounds.' },
      plotTwist: { how: 'Finish a generation with every quirk.' },
      fridayDeploy: { how: 'Start a new round on a Friday.' },
      tableFlip: { how: 'Start a new round for next to nothing.' },
    },
    sheets: { 0: { perk: 'Every round starts with 5,000 sand.' } },
    figures: {
      spans: { edition: 'This round' },
      quickest: 'Quickest round',
      first: 'Rounds',
      editions: 'Rounds of this generation',
      finished: (editions) =>
        editions === 1 ? '1 round finished so far' : `${count(editions)} rounds finished so far`,
    },
  },
  menu: {
    story:
      'For everyone who is waiting for an answer: solve a few puzzles while your AI is still thinking. Or let the robots do it.',
    save: { versus: { parameters: 'Points', version: 'Round' } },
  },
}

export default words
