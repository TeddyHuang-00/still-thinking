<script lang="ts">
  import type { ArrowView, Direction } from '../../engine/protocol'
  import Arrow from './Arrow.svelte'
  import { wayOf } from './way'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const arrow = (heading: Direction, cells: number[], link = false): ArrowView => ({
    cells,
    heading,
    gone: false,
    tied: null,
    free: null,
    link,
  })
  /** Boards of four by four, with how far their first arrow has gone. */
  const lessons = [
    { arrows: [arrow('right', [6, 5, 9, 13]), arrow('up', [3, 2, 1, 0, 4, 8])], away: 1.35 },
    { arrows: [arrow('right', [5, 4, 8, 12]), arrow('down', [15, 11, 7, 3, 2])], away: 0 },
    {
      arrows: [
        arrow('up', [2, 6, 10, 9]),
        arrow('right', [5, 4, 8], true),
        arrow('up', [13, 14, 15], true),
      ],
      away: 1.6,
    },
  ]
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
