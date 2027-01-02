<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<path class="rim" d={way} />
<path class="skin" d={way} />
<path class="spots" d={way} />

<style>
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .rim {
    stroke: var(--stroke);
    stroke-width: 9;
  }

  .skin {
    stroke: var(--host-soft);
    stroke-width: 7.2;
  }

  /* Nearly points, because one of no length at all is missing at the end of a way. */
  .spots {
    stroke: rgb(255 255 255 / 55%);
    stroke-dasharray: 0.02 9.98;
    stroke-dashoffset: 0.01px;
    stroke-width: 3;
  }
</style>
