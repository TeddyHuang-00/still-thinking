import type { Mode, Theme } from './types'

/** The CSS variables that components may use. */
export function cssVariables(theme: Theme, mode: Mode): Record<string, string> {
  const { games, ...palette } = theme.palettes[mode]
  const variables: Record<string, string> = {
    '--font-display': theme.fonts.display,
    '--font-body': theme.fonts.body,
    '--radius': theme.shape.radius,
    '--line-width': theme.shape.line,
    '--frame-width': theme.shape.frame,
    '--edge': theme.edge?.[mode] ?? 'none',
    '--background': palette.background,
    '--surface': palette.surface,
    '--text': palette.text,
    '--text-soft': palette.textSoft,
    '--line': palette.line,
    '--danger': palette.danger,
  }
  for (const [game, colours] of Object.entries(games)) {
    variables[`--${game}-accent`] = colours.accent
    variables[`--${game}-on-accent`] = colours.onAccent
  }
  return variables
}
