import type { Palette, Theme } from './types'

/** The CSS variables that components may use. */
export function cssVariables(
  theme: Theme,
  { games, fonts = theme.fonts, ...palette }: Palette,
): Record<string, string> {
  const variables: Record<string, string> = {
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
  return variables
}
