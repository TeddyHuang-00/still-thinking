<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Tile = $derived(appearance.theme!.skins.pipesTile)
  /** Boards of three by three with the source in the middle, and which tiles are wet. */
  const lessons = [
    { tiles: [6, 8, 4, 3, 14, 3, 2, 11, 8], wet: '110110111' },
    { tiles: [6, 8, 4, 3, 14, 9, 2, 14, 8], wet: '111111000' },
    { tiles: [6, 8, 4, 3, 14, 9, 2, 11, 8], wet: '111111111' },
  ]
  const lesson = $derived(lessons[card]!)
</script>

<svg viewBox="-1 -1 32 32" class={{ edge: card === 1 }}>
  <path class="lines" d="M0 10H30M0 20H30M10 0V30M20 0V30" />
  {#each lesson.tiles as ends, at (at)}
    <g transform="translate({(at % 3) * 10} {Math.floor(at / 3) * 10})">
      <Tile {ends} wet={lesson.wet[at] === '1'} source={at === 4} loose={false} />
    </g>
  {/each}
  <rect width="30" height="30" />
</svg>

<style>
  svg {
    --on-accent: var(--pipes-on-accent);

    height: 100%;
    max-width: 100%;
  }

  .lines {
    stroke: var(--line);
    stroke-width: 0.3;
  }

  rect {
    fill: none;
    stroke: var(--text);
    stroke-width: 1;
  }

  .edge rect {
    stroke: var(--danger);
    stroke-width: 1.6;
  }
</style>
