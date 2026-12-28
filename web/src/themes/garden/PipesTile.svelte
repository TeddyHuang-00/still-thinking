<svelte:options namespace="svg" />

<script lang="ts">
  import { pipe } from '../../games/pipes/turns'
  import { petals } from './flowers'

  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()

  const way = $derived(pipe(ends))
  const plant = $derived(!loose && !source && [1, 2, 4, 8].includes(ends))
</script>

<!-- A brook through the lawn, with a bud at every end that opens once it gets water -->
<g class={{ wet, loose }}>
  <path class="bank" d={way} />
  <path class="ground" d={way} />
  <path class="water" d={way} />
  <path class="water glint" d={way} />
  {#if source}
    <circle class="stone" cx="5" cy="5" r="3.9" />
    <circle class="well" cx="5" cy="5" r="2.9" />
    <path class="drop" d="M5 3C6 4.3 6.6 4.9 6.6 5.7a1.6 1.6 0 0 1-3.2 0C3.4 4.9 4 4.3 5 3z" />
  {:else if plant}
    <g transform="translate(5 5)">
      <circle class="bush" r="2.7" />
      <g class="bloom">
        <path d={petals(6, 4.3, 1.85)} />
        <circle r="1.15" />
      </g>
      <circle class="bud" r="1.3" />
    </g>
  {/if}
</g>

<style>
  path,
  circle {
    stroke-linejoin: round;
  }

  .bank,
  .ground,
  .water {
    fill: none;
  }

  .bank {
    stroke: var(--bank);
    stroke-width: 4.3;
  }

  .ground {
    stroke: var(--dry);
    stroke-width: 2.7;
  }

  .water {
    stroke: var(--water);
    stroke-width: 2.7;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .glint {
    stroke: #fff;
    stroke-dasharray: 2.5 2.5;
    stroke-dashoffset: -1.25;
    stroke-linecap: round;
    stroke-width: 0.45;
  }

  .wet .water {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  .wet .glint {
    opacity: 0.5;
  }

  /* Stepping stones, for what bends to whatever is around it */
  .loose .bank {
    stroke-dasharray: 1.5 0.9;
  }

  .stone {
    fill: var(--stone);
  }

  .well {
    fill: var(--water);
  }

  .drop {
    fill: #fff;
  }

  .bush {
    fill: var(--leaf);
  }

  .bud {
    fill: var(--petal);
    transition: opacity 120ms ease-out;
  }

  .bloom {
    opacity: 0;
    scale: 0.3;
    transition:
      opacity 120ms ease-out,
      scale 120ms ease-out;
  }

  .bloom path {
    fill: var(--petal);
  }

  .bloom circle {
    fill: #ffe59a;
  }

  .wet .bloom {
    opacity: 1;
    scale: 1;
    transition:
      opacity 120ms ease-out var(--water-delay, 0ms),
      scale 360ms cubic-bezier(0.23, 1, 0.32, 1) var(--water-delay, 0ms);
  }

  .wet .bud {
    opacity: 0;
    transition-delay: var(--water-delay, 0ms);
  }

  @media (prefers-reduced-motion: reduce) {
    .bloom {
      scale: 1;
    }
  }
</style>
