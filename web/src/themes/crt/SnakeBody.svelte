<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<path d={way} />

<style>
  path {
    fill: none;
    stroke: var(--text);
    stroke-linecap: square;
    stroke-linejoin: miter;
    stroke-width: 7;
  }
</style>
