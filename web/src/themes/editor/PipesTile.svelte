<script lang="ts">
  import { pipe } from '../../games/pipes/turns'

  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()

  const way = $derived(pipe(ends))
  /** A line with a single end is a commit. */
  const tap = $derived([1, 2, 4, 8].includes(ends))
</script>

<!-- The history of branches that all have to come together. -->
<g class={{ wet }}>
  <path class={{ loose }} d={way} />
  {#if source}
    <circle class="root" cx="5" cy="5" r="2.7" />
    <circle cx="5" cy="5" r="1.3" />
  {:else if tap && !loose}
    <circle class="tap" cx="5" cy="5" r="1.7" />
  {/if}
</g>

<style>
  g {
    color: color-mix(in srgb, var(--text) 45%, var(--surface));
    transition: color 160ms ease-out;
  }

  .wet {
    color: var(--accent);
    transition-delay: var(--water-delay, 0ms);
  }

  path {
    fill: none;
    stroke: currentColor;
    stroke-linejoin: round;
    stroke-width: 1.05;
  }

  /* Bends to whatever is around it. */
  .loose {
    stroke-dasharray: 0.9 0.6;
  }

  circle {
    fill: currentColor;
  }

  :is(.root, .tap) {
    fill: var(--surface);
    stroke: currentColor;
    stroke-width: 0.9;
  }

  .wet .tap {
    fill: currentColor;
  }
</style>
