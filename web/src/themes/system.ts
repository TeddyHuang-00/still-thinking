import type { Language } from '../text/speech.svelte'

type Fonts = Partial<Record<Language, string>> & { zh: string }

/**
 * What devices have for languages with letters of their own. The same character may look
 * different in each of them, so nothing but the fonts of the language will do.
 */
const sans: Fonts = {
  zh: "'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC'",
  ja: "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Meiryo', 'Noto Sans JP', 'Noto Sans CJK JP'",
  ko: "'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', 'Noto Sans CJK KR'",
}

const serif: Fonts = {
  zh: "'Songti SC', 'STSong', 'Noto Serif SC', 'Noto Serif CJK SC', 'Source Han Serif SC', 'SimSun'",
  ja: "'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', 'Noto Serif CJK JP', 'MS PMincho'",
  ko: "'AppleMyungjo', 'Noto Serif KR', 'Noto Serif CJK KR', 'Batang'",
}

/** With names in Chinese here and there, others do best with those of Chinese. */
const of = (fonts: Fonts, language: Language) => fonts[language] ?? fonts.zh

export const systemFonts = (language: Language) => ({
  sans: of(sans, language),
  serif: of(serif, language),
})
