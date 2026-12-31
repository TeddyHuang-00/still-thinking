export type Sky = 'clear' | 'cloudy' | 'lightRain' | 'rain' | 'storm' | 'fog' | 'wind' | 'snow'

export interface File {
  /** Locks that have to be open for it. */
  after: number
  number: number
  sky: Sky
  degrees: number
  read: string
}

/** What lies behind the locks, in the order in which it is found. */
const files: File[] = (
  [
    [1, 1, 'lightRain', 14, '06:12'],
    [2, 2, 'cloudy', 15, '06:12'],
    [3, 4, 'rain', 13, '06:14'],
    [5, 7, 'clear', 16, '06:11'],
    [8, 12, 'fog', 11, '06:13'],
    [12, 31, 'clear', 4, '06:12'],
    [17, 58, 'snow', -2, '06:20'],
    [23, 90, 'wind', 5, '06:12'],
    [30, 133, 'rain', 8, '06:31'],
    [40, 180, 'clear', 18, '06:15'],
    [70, 245, 'clear', 26, '06:45'],
    [130, 301, 'storm', 21, '07:02'],
    [250, 366, 'lightRain', 14, '06:12'],
    [500, 412, 'fog', 3, '07:30'],
    [1000, 500, 'wind', 9, '07:41'],
    [2000, 611, 'storm', 24, '08:05'],
    [3500, 730, 'cloudy', 14, '08:52'],
    [6000, 845, 'snow', -1, '09:10'],
    [9000, 1001, 'clear', 27, '10:40'],
    [14000, 1096, 'lightRain', 14, '11:55'],
  ] as const
).map(([after, number, sky, degrees, read]) => ({ after, number, sky, degrees, read }))

export const nameOf = ({ number }: File) => `weather/${String(number).padStart(4, '0')}.txt`

/** Those that the player has, the latest first. */
export const found = (cracked: number) => files.filter(({ after }) => after <= cracked).toReversed()

/** How many locks it takes until there is another one. */
export function ahead(cracked: number): number | undefined {
  const next = files.find(({ after }) => after > cracked)
  return next && next.after - cracked
}
