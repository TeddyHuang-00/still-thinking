<svelte:options namespace="svg" />

<script lang="ts">
  let { way, parts }: { way: string; parts?: number } = $props()
</script>

<g style:--parts={parts}>
  <path class="rim" d={way} />
  <path class="skin" d={way} />
  {#if parts !== undefined}<path class="spots" d={way} />{/if}
</g>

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
    stroke-dashoffset: calc(0.01px - var(--parts) * 1px);
    stroke-width: 3;
  }
</style>
