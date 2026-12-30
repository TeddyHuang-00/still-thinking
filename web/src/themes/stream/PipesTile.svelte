<svelte:options namespace="svg" />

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
  const lamp = $derived(!loose && !source && [1, 2, 4, 8].includes(ends))
</script>

<!-- Cables, and a little screen at every end that wakes up -->
<g class={{ wet, loose }}>
  <path class="rim" d={way} />
  <path class="pipe" d={way} />
  <path class="water" d={way} />
  {#if source}
    <circle class="hub" cx="5" cy="5" r="3.1" />
    <path class="bolt" d="M5.700 2.700L3.700 5.300H4.900L4.300 7.300L6.300 4.700H5.100Z" />
  {:else if lamp}
    <circle class="face" cx="5" cy="5" r="2.9" />
    <g class="asleep">
      <path d="M3.500 5.200Q4 5.700 4.400 5.200M5.600 5.200Q6 5.700 6.500 5.200" />
    </g>
    <g class="awake">
      <circle class="face lit" cx="5" cy="5" r="2.9" />
      <path d="M3.900 4.400v.5M6.100 4.400v.5M3.900 6Q5 7 6.100 6" />
    </g>
  {/if}
</g>

<style>
  path {
    fill: none;
    stroke-linejoin: round;
  }

  .rim {
    stroke: var(--stroke);
    stroke-width: 3.7;
  }

  /* Each is a little longer than what is below it, which would show between two tiles otherwise. */
  .pipe,
  .water {
    scale: 1.025;
    transform-origin: 5px 5px;
  }

  .pipe {
    stroke: var(--surface);
    stroke-width: 2.6;
  }

  .water {
    stroke: var(--host-soft);
    stroke-width: 2.6;
    scale: 1.05;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .wet .water {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  /* In pieces, for what bends to whatever is around it */
  .loose .pipe {
    stroke-dasharray: 1.3 0.7;
  }

  .face,
  .hub {
    fill: var(--surface);
    stroke: var(--stroke);
    stroke-width: 0.55;
  }

  .hub {
    fill: var(--host);
  }

  .bolt {
    fill: var(--on-host);
    stroke: none;
  }

  .asleep path,
  .awake path {
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 0.5;
  }

  .awake path {
    stroke: var(--on-second);
    stroke-width: 0.6;
  }

  .lit {
    fill: var(--second);
  }

  .awake {
    opacity: 0;
    scale: 0.6;
    transform-origin: 5px 5px;
    transition:
      opacity 120ms ease-out,
      scale 120ms ease-out;
  }

  .wet .awake {
    opacity: 1;
    scale: 1;
    transition:
      opacity 120ms ease-out var(--water-delay, 0ms),
      scale 320ms cubic-bezier(0.34, 1.4, 0.64, 1) var(--water-delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    .awake {
      scale: 1;
    }
  }
</style>
