import type { Language } from '../../text/speech.svelte'
import type { Option } from '../options'
import type { Terms } from '../types'

/** Fonts of both cosy themes. Chinese headings look handwritten, and all else is plain. */
export const BODY =
  "'Still Thinking Nunito', 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC', sans-serif"
export const HAPPY = "'Still Thinking Happy'"

/** Whether to do without the words of the trade. */
export const words: Option = { is: 'switch', usual: () => true }

type Said = Pick<Terms, 'progress' | 'edition' | 'newEdition' | 'volume' | 'newVolume' | 'plain'>

/** What both of them call the big steps. */
export const said: Record<Language, Said> = {
  en: {
    progress: 'Training',
    edition: (number) => `Version ${number}`,
    newEdition: 'Train a new version',
    volume: (number) => `Generation ${number}`,
    newVolume: (number) => `Hand over to Generation ${number}`,
    plain: {
      progress: 'Progress',
      edition: (number) => `Round ${number}`,
      newEdition: 'Start a new round',
    },
  },
  zh: {
    progress: '训练',
    edition: (number) => `版本\u00a0${number}`,
    newEdition: '训练新版本',
    volume: (number) => `第\u00a0${number}\u00a0代`,
    newVolume: (number) => `交给第\u00a0${number}\u00a0代`,
    plain: {
      progress: '成长',
      edition: (number) => `第\u00a0${number}\u00a0轮`,
      newEdition: '开始新的一轮',
    },
  },
}
