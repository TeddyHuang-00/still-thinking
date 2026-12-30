import type { Acting } from '../pkg/puppet'
import { comet, glimmer } from '../props'

export default {
  tempo: 0.91,
  energy: 0.75,
  side: -1,
  lids: 0.035,
  rest: 'read',
  cues: {
    hello: 'greet',
    back: 'heart',
    think: 'consider',
    win: 'sway',
    boom: 'sink',
    buy: 'perk',
    poke: 'avert',
  },
  idles: [
    {
      lasts: 4.91,
      looks: {
        0: [-0.57, -0.5],
        1.68: [-0.49, -0.6],
        2.36: [0.03, -0.85],
        3.31: [0.68, -0.51],
        4.22: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'ponder', weight: 0.54 },
        1.89: { face: 'wow', gesture: 'listen', weight: 0.61 },
        3.75: { face: 'smile' },
      },
      props: [
        comet(
          'rose',
          {
            1.2: [-1, -0.75],
            1.9: [-0.45, -1.51],
            2.6: [0.45, -1.63],
            3.3: [0, 0, 'prism'],
          },
          1.3,
          0.7,
        ),
        comet(
          'gold',
          {
            1.3: [-1, -0.55],
            2.0: [-0.45, -1.6],
            2.7: [0.45, -1.72],
            3.4: [0, 0, 'prism'],
          },
          1.3,
          0.7,
        ),
        comet(
          'mint',
          {
            1.4: [-1, -0.35],
            2.1: [-0.45, -1.69],
            2.8: [0.45, -1.81],
            3.5: [0, 0, 'prism'],
          },
          1.3,
          0.7,
        ),
        glimmer('prism', 3.25, 1.4),
      ],
    },
    {
      lasts: 3.94,
      looks: {
        0: [-0.37, 0.26],
        0.97: [0, 0.28, 0.97],
        1.79: [0.03, 0.28, 0.97],
        2.55: [0.25, -0.15],
        3.24: [0, 0],
      },
      beats: {
        0: { face: 'calm', gesture: 'sway', weight: 0.56 },
        1.95: { face: 'smile', gesture: 'arch', weight: 0.4 },
      },
    },
  ],
  win: {
    lasts: 4.81,
    looks: {
      1.16: [0, 0],
      1.51: [0.85, -0.16],
      2.43: [0.2, -0.84],
      3.39: [-0.76, -0.45],
      4.06: [0, 0],
    },
    beats: {
      1.23: { face: 'wow' },
      2.46: { face: 'smile', gesture: 'listen', weight: 0.5 },
      3.75: { face: 'shy' },
      4.22: { face: 'smile' },
    },
    props: [
      comet(
        'rose',
        {
          1.3: [0, 0, 'prism'],
          2.0: [0.45, -1.63],
          2.7: [-0.45, -1.51],
          3.4: [-1, -0.55],
        },
        1.3,
        0.7,
      ),
      comet(
        'gold',
        {
          1.4: [0, 0, 'prism'],
          2.1: [0.45, -1.72],
          2.8: [-0.45, -1.6],
          3.5: [-1, -0.35],
        },
        1.3,
        0.7,
      ),
      comet(
        'mint',
        {
          1.5: [0, 0, 'prism'],
          2.2: [0.45, -1.81],
          2.9: [-0.45, -1.69],
          3.6: [-1, -0.15],
        },
        1.3,
        0.7,
      ),
      glimmer('prism', 1.05, 1.4),
    ],
  },
} satisfies Acting
