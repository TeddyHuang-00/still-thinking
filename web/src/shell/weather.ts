/** What somebody else keeps at home, one more file for every few locks. */
import { engine } from '../engine/client.svelte'
import { shellWords as say } from '../text/shell'

type Sky = keyof typeof say.files.skies

/** Locks that have to be open for it, its number, the sky, the degrees, and when it was read. */
const files: [after: number, number: number, sky: Sky, degrees: number, read: string][] = [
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
]

const nameOf = (number: number) => `${String(number).padStart(4, '0')}.txt`

/** All files that are there by now, and what they say. */
export const reports = (): { name: string; says: string }[] =>
  files
    .filter(([after]) => after <= (engine.view?.cracked ?? 0))
    .map(([, number, sky, degrees, read]) => ({
      name: nameOf(number),
      says: say.files.report(degrees, say.files.skies[sky], read),
    }))
