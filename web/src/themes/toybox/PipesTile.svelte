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
  const cup = $derived(!loose && !source && [1, 2, 4, 8].includes(ends))
</script>

<!-- Channels cut into wood, with a cup at every end and a duck that comes up with the water, seen from above -->
<g class={{ wet, loose }}>
  <path class="wood edge" d={way} />
  <path class="wood" d={way} />
  <path class="groove" d={way} />
  <path class="water" d={way} />
  <path class="water glint" d={way} />
  {#if source}
    <circle class="wheel dark" cx="5" cy="5.3" r="3.7" />
    <circle class="wheel" cx="5" cy="4.9" r="3.7" />
    <path class="spokes" d="M5 2.3V7.500M2.400 4.9H7.600" />
    <circle class="hub" cx="5" cy="4.9" r="1.15" />
  {:else if cup}
    <circle class="ring dark" cx="5" cy="5.2" r="3.1" />
    <circle class="ring" cx="5" cy="5" r="3.1" />
    <circle class="well" cx="5" cy="5" r="2.25" />
    <circle class="water full" cx="5" cy="5" r="2.25" />
    <g class="duck">
      <path class="body" d="M2.6 5Q3.2 3.5 5.1 3.5Q6.7 3.7 6.9 5Q6.7 6.3 5.1 6.5Q3.2 6.5 2.6 5Z" />
      <path class="wing" d="M3.7 4.4Q4.5 3.9 5.3 4.2M3.7 5.6Q4.5 6.1 5.3 5.8" />
      <path class="beak" d="M7 4.5L8 5L7 5.5Z" />
      <circle class="head" cx="6.3" cy="5" r="1.1" />
      <path class="eye" d="M6.8 4.45h.01M6.8 5.55h.01" />
    </g>
  {/if}
</g>

<style>
  path {
    stroke-linejoin: round;
  }

  .wood,
  .groove,
  .water:not(.full) {
    fill: none;
  }

  .wood {
    stroke: var(--channel);
    stroke-width: 4.3;
  }

  .edge {
    stroke: var(--channel-dark);
    stroke-width: 5;
  }

  .groove {
    stroke: var(--groove);
    stroke-width: 2.3;
  }

  .water {
    stroke: #3f9fd0;
    stroke-width: 2.3;
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .full {
    fill: #3f9fd0;
    stroke: none;
  }

  .glint {
    stroke: #d8f3ff;
    stroke-dasharray: 2.5 2.5;
    stroke-dashoffset: -1.25;
    stroke-linecap: round;
    stroke-width: 0.5;
  }

  .wet .water {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  .wet .glint {
    opacity: 0.6;
  }

  /* In pieces, for what bends to whatever is around it */
  .loose .wood {
    stroke-dasharray: 1.7 0.8;
  }

  .ring {
    fill: var(--channel);
  }

  .ring.dark {
    fill: var(--channel-dark);
  }

  .well {
    fill: var(--groove);
  }

  .wheel {
    fill: #d0402a;
  }

  .wheel.dark {
    fill: #8c2616;
  }

  .spokes {
    stroke: #ff9c85;
    stroke-linecap: round;
    stroke-width: 1;
  }

  .hub {
    fill: #f2dcae;
  }

  .duck {
    opacity: 0;
    scale: 0.4;
    transform-origin: 5px 5px;
    transition:
      opacity 120ms ease-out,
      scale 120ms ease-out;
  }

  .wet .duck {
    opacity: 1;
    scale: 1;
    transition:
      opacity 120ms ease-out var(--water-delay, 0ms),
      scale 360ms cubic-bezier(0.23, 1, 0.32, 1) var(--water-delay, 0ms);
  }

  .body {
    fill: #ffd23f;
  }

  .beak {
    fill: #f07a2a;
  }

  .head {
    fill: #ffe06a;
  }

  .wing,
  .eye {
    fill: none;
    stroke-linecap: round;
  }

  .wing {
    stroke: #e0a21c;
    stroke-width: 0.35;
  }

  .eye {
    stroke: #2a1709;
    stroke-width: 0.45;
  }

  @media (prefers-reduced-motion: reduce) {
    .duck {
      scale: 1;
    }
  }
</style>
