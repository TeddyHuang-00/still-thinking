<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<!-- The way that an optimiser took, with a dot for every step -->
<path d={way} />
<path class="dots" d={way} />
<path class="dots inner" d={way} />

<style>
  path {
    fill: none;
    stroke: var(--trail);
    stroke-linejoin: round;
    stroke-width: 1.1;
  }

  .dots {
    stroke-dasharray: 0.02 9.98;
    stroke-dashoffset: 0.01px;
    stroke-linecap: round;
    stroke-width: 5.4;
  }

  .inner {
    stroke: var(--dot);
    stroke-width: 4.1;
  }
</style>
