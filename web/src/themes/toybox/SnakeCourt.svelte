<svelte:options namespace="svg" />

<script lang="ts">
  let { side }: { food: unknown[]; side: number } = $props()
</script>

<!-- A seam, sewn by hand -->
<rect x="1.8" y="1.8" width={side * 10 - 3.6} height={side * 10 - 3.6} rx="4" />

<style>
  rect {
    fill: none;
    stroke: var(--thread);
    stroke-dasharray: 2.6 1.8;
    stroke-linecap: round;
    stroke-width: 0.55;
  }
</style>
