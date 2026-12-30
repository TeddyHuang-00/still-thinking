<svelte:options namespace="svg" />

<script lang="ts">
  let { way, parts }: { way: string; parts?: number } = $props()
</script>

<!-- A ribbon with a golden edge -->
<g style:--parts={parts}>
  <path class="rim" d={way} />
  <path class="edge" d={way} />
  <path class="silk" d={way} />
  {#if parts !== undefined}<path class="knots" d={way} />{/if}
</g>

<style>
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .rim {
    stroke: var(--rim);
    stroke-width: 8.6;
  }

  .edge {
    stroke: var(--gold);
    stroke-width: 7.6;
  }

  .silk {
    stroke: var(--host);
    stroke-width: 6;
  }

  /* Nearly points, because one of no length at all is missing at the end of a way. */
  .knots {
    stroke: rgb(255 255 255 / 60%);
    stroke-dasharray: 0.02 9.98;
    stroke-dashoffset: calc(0.01px - var(--parts) * 1px);
    stroke-width: 1.8;
  }
</style>
