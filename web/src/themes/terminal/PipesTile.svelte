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
  /** A pipe with a single end leads to a tap. */
  const tap = $derived([1, 2, 4, 8].includes(ends))
</script>

<g class={{ wet }}>
  <path class={{ loose }} d={way} />
  {#if wet && !loose}<path class="glint" d={way} />{/if}
  {#if source}
    <rect x="2.4" y="2.4" width="5.2" height="5.2" rx="1.2" />
  {:else if tap && !loose}
    <circle cx="5" cy="5" r="1.7" />
  {/if}
</g>

<style>
  g {
    color: color-mix(in srgb, var(--text) 55%, var(--surface));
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
    stroke-width: 1.8;
  }

  /* Light along the tube, always from the same side. */
  .glint {
    stroke: rgb(255 255 255 / 0.5);
    stroke-width: 0.3;
    transform: translate(-0.4px, -0.4px);
  }

  /* Rubber bends to whatever is around it. */
  .loose {
    stroke-dasharray: 0.9 0.6;
  }

  rect,
  circle {
    fill: currentColor;
  }

  circle {
    stroke: currentColor;
    stroke-width: 0.4;
  }
</style>
