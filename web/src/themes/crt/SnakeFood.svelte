<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()
</script>

{#if golden === undefined}
  <path d="M-1 -3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z" />
{:else}
  <path d="M-1 -5H1V-3H3V-1H4V1H2V3H-2V1H-4V-1H-3V-3H-1Z" />
  <!-- What is left of its time -->
  <path d="M-4 4H{-4 + 8 * golden}V5.2H-4Z" />
{/if}

<style>
  path {
    fill: var(--danger);
  }
</style>
