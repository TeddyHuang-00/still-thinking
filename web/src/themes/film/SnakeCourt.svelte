<svelte:options namespace="svg" />

<script lang="ts">
  let { side }: { food: unknown[]; side: number } = $props()

  const wide = $derived(side * 10)
  /** Two corners of what a finder frames, and all four with their mirror images. */
  const corner = 'M3 9V3H9'
</script>

<!-- What one sees in a finder -->
<g>
  {#each [0, 90, 180, 270] as turn (turn)}
    <path d={corner} transform="rotate({turn} {wide / 2} {wide / 2})" />
  {/each}
</g>

<style>
  path {
    fill: none;
    stroke: var(--finder);
    stroke-width: 0.6;
  }
</style>
