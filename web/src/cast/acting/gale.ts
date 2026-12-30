import type { Acting, Prop } from '../pkg/puppet'
import { each, glimmer } from '../props'

export default {
  tempo: 1.03,
  energy: 0.98,
  side: 1,
  lids: 0.055,
  rest: 'arch',
  cues: {
    hello: 'flourish',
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
        path: { 0: [0, -1.85] },
        size: { 0: 1.17 },
        part: { 0.84: 0, 2.63: 1 },
      },
      ...each(7, (i): Prop => {
        const u = i / 6
        const at = 0.95 + 0.26 * i
        return {
          tile: i % 2 ? 'cream' : 'scarlet',
          path: { 0: [1 - 2 * u, -1.55 - 0.44 * u + 0.24 * Math.sin(Math.PI * u)] },
          size: { [at]: 0, [at + 0.3]: 1 },
          turn: {
            [at]: 0.3,
            [at + 0.4]: -0.05,
            [at + 0.8]: 0.22,
            [at + 1.2]: 0,
            [at + 1.6]: 0.2,
            [at + 2]: 0.02,
            [at + 2.5]: 0.17,
          },
        }
      }),
      glimmer('badge', 2.85, 1.1),
    ],
  },
} satisfies Acting
