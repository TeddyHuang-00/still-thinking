import type { Feat, GameId } from '../engine/protocol'
import type { Part } from './reached'

interface Sheet {
  feats: Feat[]
  colour: GameId | 'danger' | 'text'
  /** What the player has to know of before it turns up. */
  from?: Part
}

/** The album: six achievements on each sheet, in the order of the engine. */
export const sheets: Sheet[] = [
  {
    colour: 'mines',
    feats: ['helloWorld', 'myMachine', 'skillIssue', 'over9000', 'mergeConflict', 'backup'],
  },
  {
    colour: 'merge',
    from: 'merge',
    feats: ['flawless', 'thatsTheGame', 'snaaake', 'nokia', 'chainOfThought', 'theAnswer'],
  },
  {
    colour: 'snake',
    from: 'tower',
    feats: ['shipIt', 'takeThis', 'takeMyMoney', 'compiling', 'letThemCook', 'unlimitedPower'],
  },
  {
    colour: 'tower',
    from: 'versions',
    feats: ['overlords', 'scalingLaws', 'tenTimes', 'neverGiveUp', 'tenThousandHours', 'trueFans'],
  },
  {
    colour: 'sudoku',
    from: 'sudoku',
    feats: ['sudo', 'tenthDigit', 'galaxyBrain', 'deepResearch', 'cogito', 'agi'],
  },
  {
    colour: 'pipes',
    from: 'pipes',
    feats: [
      'seriesOfTubes',
      'waterEverywhere',
      'rubberDuck',
      'dependencyHell',
      'measureTwice',
      'rateLimited',
    ],
  },
  {
    colour: 'nonogram',
    from: 'nonogram',
    feats: [
      'soulPainter',
      'happyAccident',
      'nightAtTheMuseum',
      'bigPicture',
      'zeroShot',
      'pixelPerfect',
    ],
  },
  {
    colour: 'danger',
    from: 'versions',
    feats: ['pressF', 'taskFailed', 'leeroy', 'hallucination', 'ouroboros', 'speedrun'],
  },
  {
    colour: 'mines',
    from: 'generations',
    feats: ['newGamePlus', 'deeper', 'allOfThem', 'allYourBase', 'contextWindow', 'balanced'],
  },
  {
    colour: 'arrows',
    from: 'arrows',
    feats: [
      'inTheKnee',
      'forcePush',
      'comingTogether',
      'noScope',
      'ifThisThenThat',
      'rubeGoldberg',
    ],
  },
  {
    colour: 'merge',
    from: 'password',
    feats: ['correctHorse', 'hunter2', 'boomer', 'move37', 'itsAlive', 'glider'],
  },
  {
    colour: 'text',
    from: 'next',
    feats: ['avogadro', 'snap', 'monaLisa', 'groundhogDay', 'plotTwist', 'singularity'],
  },
]

/** Nobody is told how to get these. */
export const secrets = [
  'darkRoom',
  'konami',
  'insomnia',
  'thereYet',
  'quitVim',
  'tabHoarder',
  'fridayDeploy',
  'rtfm',
  'tableFlip',
  'oneMoreTurn',
  'idleHands',
  'touchGrass',
  'sandwich',
  'rmRf',
  'amber',
  'warGames',
  'typist',
  'unanswered',
  'reskin',
  'paperJam',
  'heisenbug',
  'reviewerTwo',
  'busyBee',
  'lostMarbles',
  'sayCheese',
  'hotMic',
  'silence',
] as const satisfies Feat[]

export type Secret = (typeof secrets)[number]

export const isSecret = (feat: Feat): feat is Secret => secrets.some((secret) => secret === feat)

/** The colour that a stamp is printed in. */
export function inkOf(feat: Feat): string {
  const colour = sheets.find(({ feats }) => feats.includes(feat))?.colour ?? 'text'
  return colour === 'danger' || colour === 'text' ? `var(--${colour})` : `var(--${colour}-accent)`
}
