import type { Language } from '../text/speech.svelte'
import { systemFonts } from './system'
import type { Palette, Theme } from './types'

/**
 * The CSS variables that components may use. Themes name the fonts for letters other than
 * Latin ones by the first three.
 */
export function cssVariables(
  theme: Theme,
  { games, own, fonts = theme.fonts, ...palette }: Palette,
  language: Language,
): Record<string, string> {
  const system = systemFonts(language)
  const variables: Record<string, string> = {
    '--font-letters': theme.letters?.[language]?.family ?? system.sans,
    '--font-system': system.sans,
    '--font-system-serif': system.serif,
    '--font-display': fonts.display,
    '--font-body': fonts.body,
    '--radius': theme.shape.radius,
    '--line-width': theme.shape.line,
    '--frame-width': theme.shape.frame,
    '--edge': palette.edge ?? 'none',
    '--background': palette.background,
    '--surface': palette.surface,
    '--text': palette.text,
    '--text-soft': palette.textSoft,
    '--line': palette.line,
    '--outline': palette.outline ?? palette.text,
    '--danger': palette.danger,
    // Always darker than the page
    '--veil': palette.scheme === 'dark' ? palette.background : palette.text,
  }
  for (const [game, colours] of Object.entries(games)) {
    variables[`--${game}-accent`] = colours.accent
    variables[`--${game}-on-accent`] = colours.onAccent
  }
  return { ...variables, ...own }
}
