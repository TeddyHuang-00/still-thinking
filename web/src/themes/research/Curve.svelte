<script lang="ts">
  import { makes } from '../../engine/games'
  import type { GameId } from '../../engine/protocol'
  import { text } from '../../text'
  import { menuWords } from '../../text/menu'
  import { income, SPAN } from './income.svelte'
  import { ticks } from './ticks'

  /** What a game brought in lately, like the training curve of a model. */
  let { game, label }: { game: GameId; label: string } = $props()

  const WIDTH = 240
  const HEIGHT = 128
  /** Seconds before and after a moment that its band covers. */
  const AROUND = 3

  const words = $derived(menuWords.looks.research.panes)
  const resource = $derived(makes[game])
  const now = $derived(income.moments.at(-1)?.at ?? 0)
  const values = $derived(income.moments.map(({ rates }) => rates[resource]))
  const axis = $derived(ticks(Math.min(0, ...values), Math.max(0, ...values)))

  const x = (at: number) => WIDTH * (1 - (now - income.moments[at]!.at) / SPAN)
  const y = (value: number) => HEIGHT * (1 - (value - axis[0]!) / (axis.at(-1)! - axis[0]!))
  const path = (points: [number, number][]) =>
    points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')

  const line = $derived(path(values.map((value, at) => [x(at), y(value)])))
  /** The most and the least around each moment */
  const band = $derived.by(() => {
    const near = values.map((_, at) => values.slice(Math.max(0, at - AROUND), at + AROUND + 1))
    const most = near.map((few, at): [number, number] => [x(at), y(Math.max(...few))])
    const least = near.map((few, at): [number, number] => [x(at), y(Math.min(...few))])
    return path([...most, ...least.reverse()])
  })
</script>

<figure aria-hidden="true">
  <svg viewBox="-52 -7 299 171" style:--accent="var(--{game}-accent)">
    {#each axis as value (value)}
      <path class="grid" d="M0 {y(value)}H{WIDTH}" />
      <path class="tick" d="M0 {y(value)}h4" />
      <text x="-5" y={y(value) + 4} text-anchor="end">{text.amount(value)}</text>
    {/each}
    {#each [60, 40, 20, 0] as ago (ago)}
      {const at = $derived(WIDTH * (1 - ago / SPAN))}
      <path class="tick" d="M{at} {HEIGHT}v-4" />
      <text x={at} y={HEIGHT + 14} text-anchor="middle">{ago ? `−${ago}` : 0}</text>
    {/each}
    {#if values.length > 1}
      <path class="band" d="M{band}Z" />
      <path class="line" d="M{line}" />
    {/if}
    <rect width={WIDTH} height={HEIGHT} />
    <text class="name" x={WIDTH / 2} y={HEIGHT + 31} text-anchor="middle">{words.time}</text>
  </svg>
  <figcaption>{label}{words.income}</figcaption>
</figure>

<style>
  figure {
    display: grid;
    justify-items: center;
    gap: 0.15rem;
  }

  svg {
    display: block;
    width: 100%;
    max-width: 24rem;
    overflow: visible;
  }

  path,
  rect {
    fill: none;
  }

  .grid {
    stroke: var(--line);
    stroke-width: 0.7;
  }

  .tick,
  rect {
    stroke: var(--text);
    stroke-width: 0.9;
  }

  .line {
    stroke: var(--accent);
    stroke-linejoin: round;
    stroke-width: 1.7;
  }

  .band {
    fill: var(--accent);
    opacity: 0.18;
  }

  text {
    fill: var(--text);
    font: 400 11px/1 var(--font-body);
  }

  .name {
    font-size: 12.5px;
  }

  figcaption {
    font-size: 0.95rem;
    text-align: center;
  }
</style>
