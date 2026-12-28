<script lang="ts">
  import Arrow from './Arrow.svelte'
  import { lessons } from './lessons'
  import { wayOf } from './way'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const lesson = $derived(lessons[card]!)
</script>

<svg viewBox="-0.15 -0.15 4.3 4.3">
  <path class="dots" d="M0.5 0.5h4M0.5 1.5h4M0.5 2.5h4M0.5 3.5h4" />
  <rect class="frame" width="4" height="4" />
  {#each lesson.arrows as arrow, at (at)}
    <g
      class={{ first: at === 0, wrong: card === 1 && at === 1 }}
      style:--away={at === 0 ? lesson.away : 0}
    >
      {#if arrow.link}<path class="halo" d={wayOf(arrow, 4)} />{/if}
      <Arrow {arrow} width={4} beyond={2} />
    </g>
  {/each}
</svg>

<style>
  svg {
    height: 84%;
    min-height: 0;
    max-width: 90%;
    overflow: visible;
  }

  .frame {
    fill: none;
    stroke: var(--text);
    stroke-width: 0.12;
  }

  .dots {
    fill: none;
    stroke: var(--line);
    stroke-dasharray: 0 1;
    stroke-linecap: round;
    stroke-width: 0.12;
  }

  g {
    color: var(--text);
  }

  .first {
    color: var(--accent);
  }

  .wrong {
    color: var(--danger);
  }

  .halo {
    fill: none;
    stroke: var(--accent);
    stroke-linecap: square;
    stroke-linejoin: round;
    stroke-width: 0.86;
    opacity: 0.22;
  }
</style>
