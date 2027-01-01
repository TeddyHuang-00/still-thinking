import type { Acting } from '../pkg/puppet'
import { glimmer, pennant } from '../props'

/** How far down the cord is where each flag hangs, from the right */
const CORD = [-1.685, -1.619, -1.615, -1.685, -1.803, -1.948, -2.122]

export default {
  tempo: 1.03,
  energy: 0.98,
  side: 1,
  lids: 0.055,
  rest: 'arch',
  cues: {
    hello: 'salute',
    back: 'toss',
    think: 'arch',
    win: 'pump',
    boom: 'sink',
    buy: 'heart',
    poke: 'avert',
  },
  idles: [
    {
      lasts: 3.85,
      looks: {
        0: [0.64, -0.31],
        1: [0.74, -0.47],
        1.72: [-0.57, -0.31],
        2.75: [-0.64, -0.22],
        3.31: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'arch' },
        1.31: { face: 'wow', gesture: 'toss', weight: 0.59 },
        2.71: { face: 'smile', gesture: 'listen', weight: 0.4 },
      },
      props: [glimmer('badge', 1.35)],
    },
    {
      lasts: 4.12,
      looks: { 0: [-0.74, -0.14], 2.34: [0.73, -0.12], 2.9: [0.67, -0.18], 3.55: [0, 0] },
      beats: {
        0: { face: 'serious', gesture: 'sway', weight: 0.56 },
        2.49: { face: 'smile', gesture: 'incline', weight: 0.59 },
      },
    },
  ],
  win: {
    lasts: 4.24,
    looks: { 0.88: [0, 0], 1.24: [0.71, -0.28], 2.52: [-0.75, -0.61], 3.22: [0, 0] },
    beats: {
      1: { face: 'wow', gesture: 'listen', weight: 0.62 },
      2.44: { face: 'smile', gesture: 'flourish' },
    },
    props: [
      {
        tile: 'cord',
        // It is tied on from the right.
        flip: true,
        path: { 0: [0, -1.85, 'middle'] },
        size: { 0: 1.17 },
        part: { 0.84: 0, 2.63: 1 },
      },
      ...CORD.map((y, i) => {
        // The cord gets there a little before.
        const at = [1.08, 1.35, 1.55, 1.74, 1.92, 2.12, 2.39][i]!
        const swing = [0.3, -0.05, 0.22, 0, 0.2, 0.02, 0.17].map((turn, n) => [at + 0.4 * n, turn])
        const tile = i % 2 ? 'cream' : 'scarlet'
        return pennant(tile, [2.03 * (1 - i / 3), y], 0.16, Object.fromEntries(swing))
      }),
      glimmer('badge', 2.85, 1.1),
    ],
  },
} satisfies Acting
