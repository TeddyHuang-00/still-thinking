<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<!-- A ribbon with a golden edge -->

<path class="rim" d={way} />
<path class="edge" d={way} />
<path class="silk" d={way} />
<path class="knots" d={way} />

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
    stroke-dashoffset: 0.01px;
    stroke-width: 1.8;
  }
</style>
