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
  const tap = $derived(!loose && [1, 2, 4, 8].includes(ends))
</script>

<g class={{ wet, loose }}>
  <path class="wall" d={way} />
  {#if tap}<circle class="wall" cx="5" cy="5" r="2.1" />{/if}
  {#if loose}<circle class="wall" cx="5" cy="5" r="1.4" />{/if}
  <path class="inside" d={way} />
  {#if tap}<circle class="inside" cx="5" cy="5" r="1.4" />{/if}
  <g class="water">
    <path d={way} />
    {#if tap}<circle cx="5" cy="5" r="1.4" />{/if}
  </g>
  {#if source}
    <circle class="source" cx="5" cy="5" r="2.6" />
    <path class="drop" d="M5 3.2C6 4.5 6.5 5 6.5 5.7a1.5 1.5 0 0 1-3 0C3.5 5 4 4.5 5 3.2z" />
  {/if}
</g>

<style>
  path,
  circle {
    fill: none;
    stroke-linecap: butt;
    stroke-linejoin: round;
  }

  .wall {
    stroke: var(--text);
    stroke-width: 3.4;
  }

  .inside {
    stroke: var(--surface);
    stroke-width: 2;
  }

  .water {
    opacity: 0;
    transition: opacity 120ms ease-out;
  }

  .water path {
    stroke: var(--accent);
    stroke-width: 2.1;
  }

  circle.wall {
    fill: var(--text);
    stroke-width: 1.2;
  }

  circle.inside {
    fill: var(--surface);
    stroke-width: 0.8;
  }

  .water circle {
    fill: var(--accent);
    stroke: var(--accent);
    stroke-width: 0.8;
  }

  .wet .water {
    opacity: 1;
    transition: opacity 200ms ease-out var(--water-delay, 0ms);
  }

  /* Rubber bends to whatever is around it. */
  .loose .wall {
    stroke-dasharray: 1.1 0.5;
  }

  .loose circle.wall {
    stroke-dasharray: none;
  }

  .source {
    fill: var(--accent);
    stroke: var(--text);
    stroke-width: 0.8;
  }

  .drop {
    fill: var(--on-accent);
  }
</style>
