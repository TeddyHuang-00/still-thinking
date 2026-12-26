<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()
</script>

{#if golden === undefined}
  <path d="M-3 -3H3V3H-3Z" />
{:else}
  <path d="M0 -4L4 0L0 4L-4 0Z" />
{/if}

<style>
  path {
    fill: var(--text);
  }
</style>
