<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'
  import { line } from './way'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const skin = $derived(appearance.theme!.skins.snake)
  /** On a court that is six squares wide. */
  const short = [14, 13, 12]
  const long = [14, 13, 19, 18, 24, 25, 26, 27, 28]
</script>

{#snippet snake(cells: number[], turn: number)}
  <skin.body way={line(cells, 6)} parts={0} />
  <g
    transform="translate({((cells[0]! % 6) + 0.5) * 10} {(Math.floor(cells[0]! / 6) + 0.5) *
      10}) rotate({turn})"
  >
    <skin.head />
  </g>
{/snippet}

{#if card === 0}
  <svg viewBox="0 0 60 50">
    {@render snake(short, 0)}
    <path class="way" d="M33 25H45V13" />
    <path class="tip" d="M42 15l3-4 3 4z" />
    <g transform="translate(45 5)"><skin.food /></g>
  </svg>
{:else if card === 1}
  <svg viewBox="0 0 60 50">
    {@render snake(long, 0)}
    <g transform="translate(43 25)"><skin.food /></g>
    <text x="43" y="14">+3</text>
    <text class="small" x="8" y="17">+1</text>
  </svg>
{:else}
  <svg viewBox="0 0 60 50">
    <path class="wall" d="M57 2V48" />
    <g class="over">{@render snake([29, 28, 27, 21, 20], 0)}</g>
    <path class="cross" d="M48 8l6 6M54 8l-6 6" />
  </svg>
{/if}

<style>
  svg {
    height: 85%;
    max-width: 90%;
  }

  .way {
    fill: none;
    stroke: var(--text);
    stroke-dasharray: 2 2;
    stroke-width: 1.2;
  }

  .tip {
    fill: var(--text);
  }

  .wall {
    stroke: var(--text);
    stroke-width: 3;
  }

  .cross {
    stroke: var(--danger);
    stroke-linecap: round;
    stroke-width: 2.2;
  }

  .over {
    opacity: 0.55;
  }

  text {
    fill: var(--text);
    font-size: 8px;
    font-weight: 800;
    text-anchor: middle;
  }

  .small {
    font-size: 5px;
  }
</style>
