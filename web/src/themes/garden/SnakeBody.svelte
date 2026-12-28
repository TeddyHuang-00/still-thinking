<svelte:options namespace="svg" />

<script lang="ts">
  let { way, parts }: { way: string; parts?: number } = $props()
</script>

<!-- A caterpillar of round pieces, each of two layers and with a pair of feet -->
{#if parts !== undefined}
  <g style:--parts={parts}>
    <path class="skin shade" transform="translate(0.7 1.2)" d={way} />
    <path class="feet" d={way} />
    <path class="skin" d={way} />
    <path class="skin back" d={way} />
    <path class="skin spot" d={way} />
  </g>
{:else}
  <path class="neck" d={way} />
{/if}

<style>
  path {
    fill: none;
    stroke: var(--skin);
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* Nearly points, because one of no length at all is missing at the end of a way. */
  .skin {
    stroke-dasharray: 0.02 9.98;
    stroke-dashoffset: calc(0.01px - var(--parts) * 1px);
    stroke-width: 9.6;
  }

  .shade {
    stroke: #16331f;
    opacity: 0.24;
  }

  .back {
    stroke: var(--skin-light);
    stroke-width: 6.6;
  }

  .spot {
    stroke: var(--skin-spot);
    stroke-width: 2.4;
  }

  .feet {
    stroke: var(--foot);
    stroke-dasharray: 1.8 8.2;
    stroke-dashoffset: calc(0.9px - var(--parts) * 1px);
    stroke-linecap: butt;
    stroke-width: 11;
  }

  .neck {
    stroke-width: 4;
  }
</style>
