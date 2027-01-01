import type { Acting, Prop, Stop } from '../pkg/puppet'
import { comes } from '../props'

const dock: Stop = [0, 0, 'dock']
const bank = -0.15
const parked = 0.48

/** The jet follows the courier through both turns. */
const flight: Prop['path'] = {
  0.15: dock,
  0.6: [-0.7, -0.88],
  1: [-0.7, -0.65],
  1.4: [-0.6, -0.95],
  1.85: [0.1, -1.7],
  2.3: [0.7, -0.95],
  2.75: [0.1, -1.75],
  3.3: [-0.62, -0.96],
  4.1: dock,
}

export default {
  tempo: 1.19,
  energy: 1.14,
  side: -1,
  lids: -0.025,
  both: { gesture: 'cheer', delay: 0.12, up: 0.816 },
  rest: 'perk',
  cues: {
    hello: 'wave',
    back: 'wave',
    think: 'idea',
    win: 'cheer',
    boom: 'protest',
    buy: 'bounce',
    poke: 'wink',
  },
  idles: [
    {
      lasts: 4.2,
      looks: {
        0.26: [0, 0],
        0.41: [-0.85, -0.13],
        1.1: [-0.66, -0.64],
        1.76: [-0.73, -0.34],
        2.14: [-0.69, -0.51],
        2.48: [-0.69, -0.2],
        3.18: [-0.82, -0.09],
        3.57: [0, 0],
      },
      beats: {
        0: { face: 'smile' },
        0.29: { face: 'wow', gesture: 'startle', weight: 0.62 },
        1.6: { face: 'smile', gesture: 'wave' },
        3.27: { face: 'smile', gesture: 'glint' },
      },
      props: [
        {
          tile: 'courier',
          frames: [2, 24],
          path: {
            0.15: dock,
            0.7: [-0.7, -0.94],
            1.2: [-0.68, -1.12],
            1.75: [-0.7, -0.63],
            2.3: [-0.68, -0.9],
            2.9: [-0.7, -0.9],
            4.05: dock,
          },
          turn: { 0.15: bank, 0.8: 0.16, 1.4: -0.14, 2: 0.15, 2.6: -0.14, 3.2: 0.05, 4.05: bank },
          size: { 0.15: parked, 0.9: 0.6, 3.1: 0.6, 4.05: parked },
        },
      ],
    },
    {
      lasts: 3.36,
      looks: {
        0: [0.21, 0.37],
        0.38: [0.5, 0.54],
        0.96: [-0.65, 0.19],
        1.6: [-0.68, 0.15],
        2.04: [0, 0],
      },
      beats: {
        0: { face: 'serious', gesture: 'peek', weight: 0.63 },
        0.97: { face: 'pout', gesture: 'huff', weight: 0.48 },
        1.89: { face: 'smile', gesture: 'bounce', weight: 0.88 },
      },
    },
  ],
  win: {
    lasts: 4.25,
    looks: {
      0.67: [0, 0],
      0.9: [-0.86, -0.2],
      1.55: [-0.37, -0.71],
      1.93: [0.58, -0.63],
      2.22: [0.81, -0.4],
      2.44: [0.82, -0.38],
      2.8: [0.02, -0.81],
      3.13: [-0.69, -0.42],
      3.62: [0, 0],
    },
    beats: {
      0.82: { face: 'wow' },
      2.03: { face: 'smile', gesture: 'peek' },
      3.23: { face: 'smile', gesture: 'glint' },
    },
    props: [
      {
        tile: 'jet',
        trail: 0.4,
        path: flight,
        size: { 0: 1.5 },
        fade: comes(0.95, 1.3, 3, 3.6),
      },
      {
        tile: 'courier',
        frames: [2, 24],
        path: flight,
        turn: { 0.15: bank, 1: 0, 1.7: 0.42, 2.25: 0.1, 2.7: -0.4, 3.3: -0.05, 4.1: bank },
        size: { 0.15: parked, 0.9: 0.6, 1.85: 0.56, 2.75: 0.56, 3.4: 0.6, 4.1: parked },
      },
    ],
  },
  props: [
    {
      tile: 'docked',
      fliesAs: 'courier',
      path: { 0: dock },
      turn: { 0: bank },
      size: { 0: parked },
    },
  ],
} satisfies Acting
