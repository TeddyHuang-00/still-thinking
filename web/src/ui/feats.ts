import type { Feat, GameId } from '../engine/protocol'

/** The album: six stamps on each sheet, in the order of the engine. */
export const sheets: { feats: Feat[]; colour: GameId | 'danger' | 'text' }[] = [
  {
    colour: 'mines',
    feats: ['helloWorld', 'myMachine', 'skillIssue', 'over9000', 'mergeConflict', 'backup'],
  },
  {
    colour: 'merge',
    feats: ['flawless', 'thatsTheGame', 'snaaake', 'nokia', 'chainOfThought', 'theAnswer'],
  },
  {
    colour: 'snake',
    feats: ['shipIt', 'takeThis', 'takeMyMoney', 'compiling', 'letThemCook', 'unlimitedPower'],
  },
  {
    colour: 'tower',
    feats: ['overlords', 'scalingLaws', 'tenTimes', 'neverGiveUp', 'tenThousandHours', 'trueFans'],
  },
  {
    colour: 'sudoku',
    feats: ['sudo', 'tenthDigit', 'galaxyBrain', 'deepResearch', 'cogito', 'agi'],
  },
  {
    colour: 'pipes',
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
    feats: ['pressF', 'taskFailed', 'leeroy', 'hallucination', 'ouroboros', 'speedrun'],
  },
  {
    colour: 'mines',
    feats: ['newGamePlus', 'deeper', 'allOfThem', 'allYourBase', 'contextWindow', 'balanced'],
  },
  {
    colour: 'text',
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
] as const satisfies Feat[]

export type Secret = (typeof secrets)[number]

export const isSecret = (feat: Feat): feat is Secret => secrets.some((secret) => secret === feat)

/** The colour that a stamp is printed in. */
export function inkOf(feat: Feat): string {
  const colour = sheets.find(({ feats }) => feats.includes(feat))?.colour ?? 'text'
  return colour === 'danger' || colour === 'text' ? `var(--${colour})` : `var(--${colour}-accent)`
}
