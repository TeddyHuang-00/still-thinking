<svelte:options namespace="svg" />

<script lang="ts">
  import { tufts } from './flowers'

  let { side }: { food: unknown[]; side: number } = $props()
</script>

{#each tufts(side) as [x, y] (`${x} ${y}`)}
  <path
    transform="translate({x} {y})"
    d="M-2.6 2Q-2 -0.5 -3 -1.8Q-1 -1 -0.7 2Q0 -2 1 -3Q1.3 -0.3 0.7 2Q1.6 -0.3 3.2 -1Q2.2 0.5 2 2Z"
  />
{/each}

<style>
  path {
    fill: var(--tuft);
  }
</style>
