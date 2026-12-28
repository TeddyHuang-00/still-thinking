<svelte:options namespace="svg" />

<script lang="ts">
  import { untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'
  import { CELL, middle } from '../../games/snake/way'
  import { outline, type Heights } from './contours'

  interface Props {
    food: { cell: number; golden: boolean }[]
    side: number
  }

  let { food, side }: Props = $props()

  /** Points in a row. Some lie outside of the court, where the lines close. */
  const POINTS = 44
  const BEYOND = 3
  /** Heights of the lines, as shares of the way across the court. */
  const LEVELS = [1.12, 0.98, 0.85, 0.73, 0.62, 0.51, 0.41, 0.31, 0.22, 0.13]
  /** How long the land takes to change, and how often it is drawn while it does. */
  const CHANGE = 260
  const EVERY = 30

  const width = $derived(side * CELL)
  const scale = $derived(width / (POINTS - 1 - 2 * BEYOND))

  /** Bends the plane, so that valleys aren't round. */
  const bend = (x: number, y: number) => {
    const [across, down] = [x / width, y / width]
    return [
      across + 0.05 * Math.sin(8 * down + 0.7) + 0.025 * Math.sin(11 * across + 6 * down),
      1.12 * down + 0.045 * Math.sin(7 * across + 1.3) + 0.022 * Math.sin(10 * down - 5 * across),
    ] as const
  }

  /** The loss, which is lowest where the food is. Several valleys run into one another. */
  const land = $derived.by((): Heights => {
    const valleys = food
      .filter(({ golden }) => !golden)
      .map(({ cell }) => {
        const { x, y } = middle(cell, side)
        return bend(x, y)
      })
    const heights = new Float64Array(POINTS * POINTS)
    for (let row = 0; row < POINTS; row++) {
      for (let column = 0; column < POINTS; column++) {
        const [x, y] = bend((column - BEYOND) * scale, (row - BEYOND) * scale)
        const sum = valleys.reduce(
          (sum, [a, b]) => sum + Math.exp(-14 * Math.hypot(x - a, y - b)),
          0,
        )
        const rim = row === 0 || column === 0 || row === POINTS - 1 || column === POINTS - 1
        heights[row * POINTS + column] = rim ? 9 : sum > 0 ? -Math.log(sum) / 14 : 2
      }
    }
    return heights
  })

  /** What is drawn. It follows the land within a moment, and starts from where it is. */
  let shown = $state.raw(untrack(() => land))
  $effect(() => {
    const to = land
    const from = untrack(() => shown)
    if (from === to) return
    if (prefersReducedMotion.current || from.length !== to.length) {
      shown = to
      return
    }
    const begin = performance.now()
    let last = begin
    let frame = requestAnimationFrame(function change(now) {
      const share = Math.min(1, (now - begin) / CHANGE)
      if (share === 1) shown = to
      else {
        frame = requestAnimationFrame(change)
        if (now - last < EVERY) return
        last = now
        const eased = 1 - (1 - share) ** 3
        shown = to.map((height, at) => from[at]! + (height - from[at]!) * eased)
      }
    })
    return () => cancelAnimationFrame(frame)
  })

  const lines = $derived(
    LEVELS.map((level) => outline(shown, POINTS, level, scale, -BEYOND * scale)),
  )
</script>

<rect width="100%" height="100%" style:fill="var(--land-0)" />
{#each lines as line, at (at)}<path d={line} style:fill="var(--land-{at + 1})" />{/each}

<style>
  path {
    stroke: var(--contour);
    stroke-width: 0.45;
    stroke-linejoin: round;
  }
</style>
