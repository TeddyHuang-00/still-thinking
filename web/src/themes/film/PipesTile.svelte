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
  const print = $derived(!loose && !source && [1, 2, 4, 8].includes(ends))
</script>

<!-- Hoses full of developer, from a bottle to prints that are still blank -->
<g class={{ wet, loose }}>
  <path class="hose dark" d={way} />
  <path class="hose" d={way} />
  <path class="inside" d={way} />
  <path class="liquid" d={way} />
  <path class="liquid glint" d={way} />
  {#if source}
    <g class="upright">
      <path
        class="bottle"
        d="M3.900 1H6.100V2.6Q8.2 3.200 8.2 4.8V8.3Q8.200 9 7.500 9H2.5Q1.800 9 1.8 8.3V4.8Q1.8 3.200 3.9 2.600Z"
      />
      <path class="cap" d="M3.600 0.500H6.4V1.7H3.6Z" />
      <path class="label" d="M1.800 4.9H8.200V7.700H1.800Z" />
      <path class="mark" d="M5 5.300V7.300M4 6.300H6" />
    </g>
  {:else if print}
    <g class="upright">
      <rect class="paper" x="1.7" y="1.5" width="6.6" height="7" rx="0.25" />
      <rect class="blank" x="2.3" y="2.1" width="5.4" height="4.8" />
      <g class="image">
        <rect class="sky" x="2.3" y="2.1" width="5.4" height="4.8" />
        <circle class="sun" cx="6" cy="3.6" r="0.75" />
        <path
          class="hill far"
          d="M2.3 5.500L3.9 3.700L5.600 5.500L6.5 4.700L7.700 5.700V6.900H2.300Z"
        />
        <path class="hill" d="M2.300 5.900Q4 5.100 5.4 5.900T7.700 5.900V6.900H2.300Z" />
      </g>
    </g>
  {/if}
</g>

<style>
  .hose,
  .inside,
  .liquid {
    fill: none;
    stroke-linejoin: round;
  }

  .hose {
    stroke: var(--hose);
    stroke-width: 3.7;
  }

  .dark {
    stroke: var(--hose-dark);
    stroke-width: 4.4;
  }

  .inside {
    stroke: var(--hose-inside);
    stroke-width: 2.3;
  }

  .liquid {
    stroke: var(--developer);
    stroke-width: 2.3;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .glint {
    stroke: #fff;
    stroke-dasharray: 2.2 2.8;
    stroke-dashoffset: -1.4;
    stroke-linecap: round;
    stroke-width: 0.5;
  }

  .wet .liquid {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  .wet .glint {
    opacity: 0.55;
  }

  /* In rings, for a hose that bends to whatever is around it */
  .loose .hose:not(.dark) {
    stroke-dasharray: 1.3 0.5;
  }

  /* Turns against its tile. */
  .upright {
    rotate: calc(var(--quarters, 0) * -90deg);
    transform-origin: 5px 5px;
    transition: var(--turning, none);
  }

  .bottle {
    fill: var(--bottle);
    stroke: var(--hose-dark);
    stroke-width: 0.35;
  }

  .cap {
    fill: #1b1816;
  }

  .label {
    fill: #fbf6e6;
  }

  .mark {
    fill: none;
    stroke: var(--wax);
    stroke-linecap: round;
    stroke-width: 0.7;
  }

  .paper {
    fill: var(--print);
    stroke: var(--hose-dark);
    stroke-width: 0.3;
  }

  .blank {
    fill: var(--blank-flat);
  }

  .image {
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  /* Slowly, as it does in a tray */
  .wet .image {
    opacity: 1;
    transition: opacity 900ms ease-out var(--water-delay, 0ms);
  }

  .sky {
    fill: var(--sky);
  }

  .sun {
    fill: var(--sun);
  }

  .hill {
    fill: var(--hill);
  }

  .far {
    fill: var(--hill-far);
  }
</style>
