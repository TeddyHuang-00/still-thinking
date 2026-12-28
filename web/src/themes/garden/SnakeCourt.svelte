<svelte:options namespace="svg" />

<script lang="ts">
  let { side }: { food: unknown[]; side: number } = $props()

  /** Tufts of grass here and there, always in the same places. */
  const tufts = $derived(
    Array.from({ length: side * side }, (_, cell) => cell)
      .filter((cell) => (cell * 7919) % 13 === 0)
      .map((cell) => `translate(${(cell % side) * 10 + 5} ${Math.floor(cell / side) * 10 + 5})`),
  )
</script>

{#each tufts as tuft (tuft)}
  <path
    transform={tuft}
    d="M-2.6 2Q-2 -0.5 -3 -1.8Q-1 -1 -0.7 2Q0 -2 1 -3Q1.3 -0.3 0.7 2Q1.6 -0.3 3.2 -1Q2.2 0.5 2 2Z"
  />
{/each}

<style>
  path {
    fill: var(--tuft);
  }
</style>
