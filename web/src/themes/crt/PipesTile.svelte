<script lang="ts">
  interface Props {
    ends: number
    wet: boolean
    source: boolean
    loose: boolean
  }

  let { ends, wet, source, loose }: Props = $props()

  /** Straight lines with sharp corners, like the characters for frames. */
  const way = $derived(
    ['V0', 'H10', 'V10', 'H0']
      .filter((_, side) => ends & (1 << side))
      .map((line) => `M5 5${line}`)
      .join(''),
  )
  /** A pipe with a single end leads to a tap. */
  const tap = $derived(!loose && [1, 2, 4, 8].includes(ends))
</script>

<g class={{ wet, loose }}>
  <path class="wall" d={way} />
  {#if tap || source}<path class="box" d="M2.4 2.4h5.2v5.2H2.4z" />{/if}
  <path class="inside" d={way} />
  {#if source}
    <path class="full" d="M2.4 2.4h5.2v5.2H2.4z" />
  {:else if tap}
    <path class="hollow" d="M3.2 3.2h3.6v3.6H3.2z" />
  {/if}
</g>

<style>
  path {
    fill: none;
    stroke-linecap: square;
    shape-rendering: crispedges;
  }

  /* Two lines with nothing between them, until there is water. */
  .wall {
    stroke: var(--text);
    stroke-width: 3.2;
  }

  .inside {
    stroke: var(--surface);
    stroke-width: 1.6;
  }

  .box,
  .full {
    fill: var(--text);
  }

  .hollow {
    fill: var(--surface);
  }

  .wet .wall,
  .wet .inside {
    stroke: var(--accent);
  }

  .wet :is(.box, .full, .hollow) {
    fill: var(--accent);
  }

  .wet path {
    transition:
      stroke 80ms var(--water-delay, 0ms),
      fill 80ms var(--water-delay, 0ms);
  }

  /* Rubber bends to whatever is around it. */
  .loose .wall {
    stroke-dasharray: 0.8 0.8;
    stroke-linecap: butt;
  }
</style>
