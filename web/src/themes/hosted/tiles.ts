/**
 * The colours of the tiles of 2048 where somebody is there: from the paper to the colour of the
 * host at 64, on to the second colour at 2048, and to ink. A wild tile has none.
 */
const TINTS = [8, 17, 26, 35, 44]

export function tileColours(power: number): { paint: string; ink: string } {
  const host = 'var(--host)'
  if (power <= 5) {
    const paint = `color-mix(in srgb, ${host} ${TINTS[power - 1]}%, var(--surface))`
    return { paint, ink: 'var(--text)' }
  }
  if (power === 6) return { paint: host, ink: 'var(--on-host)' }
  if (power <= 8) return { paint: `var(--above-${power - 6})`, ink: 'var(--on-above)' }
  if (power <= 10) {
    const share = power === 9 ? 38 : 70
    return {
      paint: `color-mix(in srgb, var(--second) ${share}%, var(--bright, white))`,
      ink: '#0b1024',
    }
  }
  if (power === 11) return { paint: 'var(--second)', ink: 'var(--on-second)' }
  const share = Math.min(90, 60 + (power - 12) * 8)
  return { paint: `color-mix(in srgb, var(--stroke) ${share}%, ${host})`, ink: 'white' }
}
