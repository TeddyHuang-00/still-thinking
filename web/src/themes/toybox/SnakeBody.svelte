<svelte:options namespace="svg" />

<script lang="ts">
  let { way, parts }: { way: string; parts?: number } = $props()
</script>

<!-- Wooden beads on a string, with the light on the upper left of each -->
<g style:--parts={parts}>
  {#if parts !== undefined}
    <path class="bead shade" d={way} transform="translate(0.9 1.3)" />
  {/if}
  <path class="string" d={way} />
  {#if parts !== undefined}
    <path class="bead rim" d={way} />
    <path class="bead" d={way} />
    <path class="bead light" d={way} transform="translate(-0.9 -1)" />
    <path class="bead gleam" d={way} transform="translate(-1.7 -1.9)" />
  {/if}
</g>

<style>
  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .string {
    stroke: #e6d3a8;
    stroke-width: 1.2;
  }

  /* Nearly points, because one of no length at all is missing at the end of a way. */
  .bead {
    stroke: var(--bead);
    stroke-dasharray: 0.02 9.98;
    stroke-dashoffset: calc(0.01px - var(--parts) * 1px);
    stroke-width: 8.6;
  }

  .shade {
    stroke: rgb(6 16 10 / 34%);
    stroke-width: 9.6;
  }

  .rim {
    stroke: var(--bead-dark);
    stroke-width: 9.6;
  }

  .light {
    stroke: var(--bead-light);
    stroke-width: 5;
  }

  .gleam {
    stroke: #fff;
    stroke-width: 1.5;
    opacity: 0.8;
  }
</style>
