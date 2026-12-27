<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<path d={way} />

<style>
  path {
    fill: none;
    stroke: var(--snake-accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 6.6;
  }
</style>
