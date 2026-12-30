import type { Acting } from '../pkg/puppet'
import { comes, glimmer } from '../props'

export default {
  tempo: 0.89,
  energy: 0.7,
  side: -1,
  lids: 0.05,
  rest: 'read',
  cues: {
    hello: 'incline',
    back: 'greet',
    think: 'hint',
    win: 'heart',
    boom: 'huff',
    buy: 'perk',
    poke: 'avert',
  },
  idles: [
    {
      lasts: 4.78,
      looks: {
        0: [-0.5, 0.53],
        0.7: [-0.64, 0.32],
        1.72: [-0.74, -0.16],
        2.07: [-0.69, -0.1],
        2.59: [-0.72, -0.22],
        3.62: [-0.49, 0.54],
        4.17: [0, 0],
      },
      beats: {
        0: { face: 'calm' },
        1.21: { face: 'wow', gesture: 'hint' },
        3.64: { face: 'shy', gesture: 'incline', weight: 0.41 },
        4.22: { face: 'smile' },
      },
      props: [
        {
          tile: 'aura',
          path: { 0: [-1, 1.4], 1.9: [-0.93, -0.35], 2.7: [-0.93, -0.35], 4.2: [0, 0, 'clasp'] },
          size: { 0: 0.6, 1.2: 0.85, 2.7: 0.85, 4.2: 0.3 },
          turn: { 0: 0, 4.2: 4 },
          fade: comes(0, 0.6, 3.6, 4.2),
        },
        {
          tile: 'crystal',
          frames: [12, 8],
          path: { 0: [-1, 1.4], 1.9: [-0.93, -0.35], 2.7: [-0.93, -0.35], 4.2: [0, 0, 'clasp'] },
          size: { 0: 0, 0.6: 0.95, 2.9: 0.95, 4.2: 0.25 },
          turn: { 0: -0.12, 1.2: 0.12, 2.3: -0.1, 3.3: 0.12 },
          fade: comes(0, 0.4, 3.95, 4.2),
        },
        glimmer('clasp', 4, 1.3),
      ],
    },
    {
      lasts: 3.62,
      looks: { 0: [-0.61, 0.42], 1.1: [-0.49, 0.55], 1.56: [0.63, 0.27], 2.89: [0, 0] },
      beats: {
        0: { face: 'serious', gesture: 'peek', weight: 0.53 },
        1.53: { face: 'pout', gesture: 'avert', weight: 0.56 },
        2.65: { face: 'smile' },
      },
    },
  ],
  win: {
    lasts: 4.37,
    looks: {
      1.19: [0, 0],
      1.53: [-0.78, -0.41],
      2.35: [-0.65, 0.06],
      3.26: [-0.27, 0.46],
      3.77: [0, 0],
    },
    beats: {
      1.4: { face: 'wow' },
      2.66: { face: 'shy', gesture: 'incline', weight: 0.56 },
      3.51: { face: 'smile' },
    },
    props: [
      {
        tile: 'aura',
        path: { 0.9: [-1, -1.1], 1.9: [-1, -0.95], 2.7: [-0.86, 0.5], 3.5: [0, 0, 'clasp'] },
        size: { 0.9: 0.6, 1.4: 0.95, 2.7: 0.8, 3.5: 0.3 },
        turn: { 0.9: 0, 3.5: 3 },
        fade: comes(0.9, 1.4, 3, 3.5),
      },
      {
        tile: 'crystal',
        frames: [12, 8],
        path: { 0.9: [-1, -1.1], 1.9: [-1, -0.95], 2.7: [-0.86, 0.5], 3.5: [0, 0, 'clasp'] },
        size: { 0.9: 0, 1.35: 1.05, 2.7: 0.9, 3.5: 0.25 },
        turn: { 0.9: 0.12, 2: -0.12, 3: 0.12 },
        fade: comes(0.9, 1.3, 3.3, 3.5),
      },
      glimmer('clasp', 3.3, 1.5),
    ],
  },
} satisfies Acting
