<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<path d={way} />
<path class="scales" d={way} />

<style>
  path {
    fill: none;
    stroke: var(--snake-accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 7.4;
  }

  /* Two in every cell, so that pieces of the body fit together. */
  .scales {
    stroke: var(--snake-on-accent);
    stroke-dasharray: 0 5;
    stroke-dashoffset: -2.5;
    stroke-width: 1.7;
    opacity: 0.8;
  }
</style>
