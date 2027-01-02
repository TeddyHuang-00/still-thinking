import type { Feat } from '../engine/protocol'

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
  'vimMode',
  'soloTower',
] as const satisfies Feat[]

export type Secret = (typeof secrets)[number]

export const isSecret = (feat: Feat): feat is Secret => secrets.some((secret) => secret === feat)
