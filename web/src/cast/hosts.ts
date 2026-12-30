/** The colours of a host, by day or by night. */
export interface Colours {
  /** Letters and outlines */
  ink: string
  accent: string
  /** The same, but lighter */
  soft: string
  /** What lies behind everything */
  pale: string
  /** Between `pale` and `soft` */
  sky: string
  /** Something else that goes well with it */
  second: string
  /** What everything is written on */
  card: string
}

export interface Host {
  /** A small sign, filled, in 24 by 24. */
  sign: string
  day: Colours
  night: Colours
}

const SIGNS = {
  fluke:
    'M12 22c-1-6-2-8-6-10C3 10 2 7 2 3c3 1 7 2 9 5 .5.8.8 1.4 1 2.200.200-.8.500-1.400 1-2.200 2-3 6-4 9-5 0 4-1 7-4 9-4 2-5 4-6 10z',
  flower:
    'M12 9.200a2.800 2.800 0 1 1 0 5.600 2.800 2.800 0 0 1 0-5.600zM12 1c1.800 2.400 1.800 4.700 0 7-1.800-2.300-1.800-4.600 0-7zm0 15c1.800 2.300 1.800 4.600 0 7-1.800-2.400-1.800-4.700 0-7zM1 12c2.400-1.800 4.700-1.800 7 0-2.300 1.800-4.600 1.800-7 0zm15 0c2.300-1.800 4.600-1.800 7 0-2.400 1.800-4.700 1.800-7 0zM4.200 4.200c3 .4 4.600 2 5 5-3-.4-4.600-2-5-5zm10.600 10.600c3 .4 4.600 2 5 5-3-.4-4.600-2-5-5zm5-10.600c-.4 3-2 4.600-5 5 .4-3 2-4.600 5-5zM9.200 14.800c-.4 3-2 4.600-5 5 .4-3 2-4.600 5-5z',
  moon: 'M14.500 2A10.200 10.200 0 1 0 22 15.500 8.600 8.600 0 0 1 14.500 2zM19 2.500l.9 2.100 2.100.9-2.100.9-.9 2.100-.9-2.100-2.100-.9 2.100-.9z',
  star: 'M12 0Q13 10 24 12Q13 14 12 24Q11 14 0 12Q11 10 12 0Z',
  gem: 'M1 8L6 3H18L23 8L12 22ZM6 9L12 18L10 9ZM14 9L12 18L18 9Z',
  cat: 'M2 3L9 7Q12 6 15 7L22 3V13C22 24 2 24 2 13ZM6 12Q8 17 10 13ZM14 13Q17 17 18 12Z',
  bow: 'M1 6Q1 2 12 9Q23 2 23 6V16Q23 21 12 14Q1 21 1 16ZM10 13L5 22L10 21L12 15L14 21L19 22L14 13Z',
  drop: 'M12 1.500C16 7.500 20 11 20 15.200A8 8 0 0 1 4 15.200C4 11 8 7.500 12 1.500ZM8 14.500A4.500 4.500 0 0 0 12 19.500V17.500A2.500 2.500 0 0 1 10 14.500Z',
  leaf: 'M11 23V13.500C4 13.500 1.500 9.500 1.500 4C7 4 11 6 12 10.500C13 5 17 2 22.500 2C22.500 8.500 19.500 12.500 13 12.500V23Z',
  shell:
    'M12 22L4.500 18.500L1.500 10L5 11.500L5.500 5L9.500 9L12 2L14.500 9L18.500 5L19 11.500L22.500 10L19.500 18.500Z',
  crown: 'M1.500 6L7 11L12 3L17 11L22.500 6L20.500 18H3.500ZM3.500 20H20.500V22.500H3.500Z',
  feather:
    'M22 2C12 2 5 7 4 16L2 22L4.500 21L6 17.500C14 18 19 13 22 2ZM8 14.500C10 11 13 8.500 17 6.500C14 9.500 11.500 11.500 8 14.500Z',
  hare: 'M7.500 11.500C4.500 7 4.500 1.500 6.500 1C9 .5 10.800 5 11 9.500H13C13.200 5 15 .5 17.500 1C19.500 1.500 19.500 7 16.500 11.500C21.500 16 18.500 22.500 12 22.500S2.500 16 7.500 11.500Z',
  paw: 'M12 11C15.500 11 19 14.500 19 18C19 20.500 17 22 15 22C13.800 22 13 21.500 12 21.500S10.200 22 9 22C7 22 5 20.500 5 18C5 14.500 8.500 11 12 11ZM4 8A2.300 3 0 1 0 4 14A2.300 3 0 1 0 4 8ZM8.800 2A2.400 3.300 0 1 0 8.800 8.600A2.400 3.300 0 1 0 8.800 2ZM15.200 2A2.400 3.300 0 1 0 15.200 8.600A2.400 3.300 0 1 0 15.200 2ZM20 8A2.300 3 0 1 0 20 14A2.300 3 0 1 0 20 8Z',
  nib: 'M9 1H15L19 11.500C19 15 14.800 18.500 13 23.500V14.200A2 2 0 1 0 11 14.200V23.500C9.200 18.500 5 15 5 11.500Z',
  cloud:
    'M6.500 20A5.500 5.500 0 0 1 5.800 9.100A6.800 6.800 0 0 1 18.700 8.300A6 6 0 0 1 17.800 20Z',
}

/** Colours around a hue, which go well with hair, eyes and clothes of about that colour. */
function around(hue: number, vivid = 1): Pick<Host, 'day' | 'night'> {
  const of = (saturation: number, light: number, at = hue) => hex(at, saturation * vivid, light)
  return {
    day: {
      ink: of(50, 23),
      accent: of(57, 43),
      soft: of(65, 69),
      pale: of(82, 96),
      sky: of(77, 87),
      second: '#b77b21',
      card: '#fffefa',
    },
    night: {
      ink: of(86, 94),
      accent: of(53, 51),
      soft: of(75, 78),
      pale: of(51, 13),
      sky: of(55, 23),
      second: '#ffd17e',
      card: of(57, 18),
    },
  }
}

function hex(hue: number, saturation: number, light: number): string {
  const [s, l] = [Math.min(1, saturation / 100), light / 100]
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/** Everyone who can be on air, in the order that they are offered. */
export const hosts = {
  whale: {
    sign: SIGNS.fluke,
    day: {
      ink: '#1b2a66',
      accent: '#2c5fd6',
      soft: '#5f9df0',
      pale: '#e8f4ff',
      sky: '#bfe1fb',
      second: '#e89a24',
      card: '#ffffff',
    },
    night: {
      ink: '#dbe9ff',
      accent: '#4d86f5',
      soft: '#7fb4ff',
      pale: '#0d1b46',
      sky: '#1a2f70',
      second: '#ffc15a',
      card: '#13235a',
    },
  },
  claudia: {
    sign: SIGNS.flower,
    day: {
      ink: '#4a2214',
      accent: '#c25a24',
      soft: '#e8925c',
      pale: '#fdf3e8',
      sky: '#f8dcc0',
      second: '#2f7a68',
      card: '#fffdf9',
    },
    night: {
      ink: '#ffe9d6',
      accent: '#d96f36',
      soft: '#f0a677',
      pale: '#25140f',
      sky: '#43241a',
      second: '#6cc9b0',
      card: '#341d16',
    },
  },
  gipity: { sign: SIGNS.bow, ...around(256) },
  twin: { sign: SIGNS.star, ...around(265) },
  wen: { sign: SIGNS.gem, ...around(222) },
  moon: {
    sign: SIGNS.moon,
    day: {
      ink: '#2a2d5e',
      accent: '#5a62c0',
      soft: '#9aa3ec',
      pale: '#f3f3fd',
      sky: '#d9dcf8',
      second: '#a8751f',
      card: '#ffffff',
    },
    night: {
      ink: '#e7e8ff',
      accent: '#6f79e0',
      soft: '#a7b0ff',
      pale: '#11132f',
      sky: '#23265a',
      second: '#f0c873',
      card: '#1b1e48',
    },
  },
  axe: { sign: SIGNS.crown, ...around(342) },
  fennec: { sign: SIGNS.cat, ...around(214, 0.45) },
  ernestine: { sign: SIGNS.drop, ...around(231) },
  sprout: { sign: SIGNS.leaf, ...around(191) },
  conch: { sign: SIGNS.shell, ...around(9) },
  gale: { sign: SIGNS.feather, ...around(357) },
  bunny: { sign: SIGNS.hare, ...around(24) },
  woolly: { sign: SIGNS.cloud, ...around(203, 0.7) },
  noodle: {
    sign: SIGNS.paw,
    day: {
      ink: '#17361f',
      accent: '#1c8a3c',
      soft: '#63c873',
      pale: '#f2fbef',
      sky: '#d2f0cf',
      second: '#c98a00',
      card: '#fffffb',
    },
    night: {
      ink: '#e4fae4',
      accent: '#279a49',
      soft: '#7be08c',
      pale: '#0c1f13',
      sky: '#163a21',
      second: '#ffd23f',
      card: '#122c1b',
    },
  },
  callie: {
    sign: SIGNS.nib,
    day: {
      ink: '#1a2560',
      accent: '#2450d8',
      soft: '#8aa5fb',
      pale: '#fdf4f1',
      sky: '#f6dcd8',
      second: '#bd4c66',
      card: '#fffdfc',
    },
    night: {
      ink: '#ffeae5',
      accent: '#4a72f0',
      soft: '#9db4ff',
      pale: '#161433',
      sky: '#2a2558',
      second: '#ff9fae',
      card: '#211e48',
    },
  },
} satisfies Record<string, Host>

export type HostId = keyof typeof hosts

export const hostIds = Object.keys(hosts) as HostId[]
